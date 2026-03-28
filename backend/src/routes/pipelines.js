const router = require('express').Router();
const db = require('../models/db');
const auth = require('../middleware/auth');

// All routes require auth
router.use(auth);

// GET all pipelines for user
router.get('/', async (req, res) => {
  const result = await db.query(
    `SELECT p.*, 
      COUNT(r.id) as total_runs,
      SUM(CASE WHEN r.status='completed' THEN 1 ELSE 0 END) as successful_runs
     FROM pipelines p
     LEFT JOIN runs r ON r.pipeline_id = p.id
     WHERE p.user_id=$1
     GROUP BY p.id
     ORDER BY p.created_at DESC`,
    [req.user.id]
  );
  res.json(result.rows);
});

// GET single pipeline
router.get('/:id', async (req, res) => {
  const result = await db.query(
    'SELECT * FROM pipelines WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Pipeline not found' });
  res.json(result.rows[0]);
});

// POST create pipeline
router.post('/', async (req, res) => {
  const { name, description, config } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });

  const defaultConfig = {
    agents: ['researcher', 'coder', 'reviewer'],
    tools: ['web_search', 'code_executor'],
    max_steps: 10,
    model: 'gpt-4o-mini',
    ...config,
  };

  const result = await db.query(
    'INSERT INTO pipelines (user_id, name, description, config) VALUES ($1,$2,$3,$4) RETURNING *',
    [req.user.id, name, description || '', defaultConfig]
  );
  res.status(201).json(result.rows[0]);
});

// PATCH update pipeline
router.patch('/:id', async (req, res) => {
  const { name, description, config, is_active } = req.body;
  const result = await db.query(
    `UPDATE pipelines SET
      name = COALESCE($1, name),
      description = COALESCE($2, description),
      config = COALESCE($3, config),
      is_active = COALESCE($4, is_active),
      updated_at = NOW()
     WHERE id=$5 AND user_id=$6 RETURNING *`,
    [name, description, config ? JSON.stringify(config) : null, is_active, req.params.id, req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Pipeline not found' });
  res.json(result.rows[0]);
});

// DELETE pipeline
router.delete('/:id', async (req, res) => {
  await db.query('DELETE FROM pipelines WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
  res.json({ message: 'Deleted' });
});

module.exports = router;
