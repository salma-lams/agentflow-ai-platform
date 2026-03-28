const router = require('express').Router();
const axios = require('axios');
const db = require('../models/db');
const auth = require('../middleware/auth');

router.use(auth);

// GET runs (with optional pipeline filter)
router.get('/', async (req, res) => {
  const { pipeline_id, limit = 20 } = req.query;
  let query = 'SELECT r.*, p.name as pipeline_name FROM runs r JOIN pipelines p ON p.id=r.pipeline_id WHERE r.user_id=$1';
  const params = [req.user.id];

  if (pipeline_id) {
    query += ' AND r.pipeline_id=$2';
    params.push(pipeline_id);
  }
  query += ' ORDER BY r.created_at DESC LIMIT $' + (params.length + 1);
  params.push(parseInt(limit));

  const result = await db.query(query, params);
  res.json(result.rows);
});

// GET single run
router.get('/:id', async (req, res) => {
  const result = await db.query(
    'SELECT r.*, p.name as pipeline_name, p.config as pipeline_config FROM runs r JOIN pipelines p ON p.id=r.pipeline_id WHERE r.id=$1 AND r.user_id=$2',
    [req.params.id, req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Run not found' });
  res.json(result.rows[0]);
});

// POST trigger new run
router.post('/', async (req, res) => {
  const { pipeline_id, input } = req.body;
  if (!pipeline_id || !input) return res.status(400).json({ error: 'pipeline_id and input required' });

  // Verify pipeline belongs to user
  const pipelineResult = await db.query(
    'SELECT * FROM pipelines WHERE id=$1 AND user_id=$2',
    [pipeline_id, req.user.id]
  );
  if (!pipelineResult.rows.length) return res.status(404).json({ error: 'Pipeline not found' });
  const pipeline = pipelineResult.rows[0];

  // Create run record
  const runResult = await db.query(
    'INSERT INTO runs (pipeline_id, user_id, input, status) VALUES ($1,$2,$3,$4) RETURNING *',
    [pipeline_id, req.user.id, input, 'pending']
  );
  const run = runResult.rows[0];

  // Trigger AI service asynchronously
  triggerAIService(run.id, input, pipeline.config).catch(console.error);

  res.status(201).json(run);
});

async function triggerAIService(runId, input, config) {
  const db2 = require('../models/db');

  try {
    // Update status to running
    await db2.query(
      'UPDATE runs SET status=$1, started_at=NOW() WHERE id=$2',
      ['running', runId]
    );

    // Call FastAPI AI service
    const response = await axios.post(
      `${process.env.AI_SERVICE_URL}/run`,
      { run_id: runId, input, config },
      { timeout: 120000 }
    );

    const { output, steps } = response.data;

    // Save results
    await db2.query(
      `UPDATE runs SET status='completed', output=$1, steps=$2, completed_at=NOW() WHERE id=$3`,
      [output, JSON.stringify(steps), runId]
    );
  } catch (err) {
    await db2.query(
      `UPDATE runs SET status='failed', error=$1, completed_at=NOW() WHERE id=$2`,
      [err.message, runId]
    );
  }
}

module.exports = router;
