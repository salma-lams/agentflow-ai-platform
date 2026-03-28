const { Pool } = require('pg');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

// STATEFUL MOCK DATA for Demo Mode (Persists during server uptime)
const state = {
  users: [
    { id: 'demo-user', email: 'demo@example.com', full_name: 'Demo User', password_hash: '$2a$12$Z0H3rTz.3FHTwZ3l2Q4C..O56M2o3o5XoFmH82n6D8qO9BwV5rD2a', created_at: new Date() }
  ],
  pipelines: [
    { id: 'p1', user_id: 'demo-user', name: 'Sample Researcher', description: 'Web research pipeline', config: { agents: ['researcher', 'summarizer'], tools: ['web_search'], max_steps: 10, model: 'gpt-4o-mini' }, is_active: true, created_at: new Date(), updated_at: new Date() }
  ],
  runs: [],
};

let pool;
try {
  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('postgres:postgres')) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    pool.on('error', (err) => logger.error('DB pool error:', err));
  }
} catch (e) {
  logger.warn('Could initialize DB pool, falling back to Stateful Mocks');
}

module.exports = {
  query: async (text, params) => {
    try {
      if (pool) return await pool.query(text, params);
      throw new Error('Using Stateful Mocks');
    } catch (err) {
      const sql = text.trim().toUpperCase();
      
      // --- USERS ---
      if (sql.includes('INSERT INTO USERS')) {
        const user = { id: uuidv4(), full_name: params[1], email: params[0], password_hash: params[2], created_at: new Date() };
        state.users.push(user);
        return { rows: [user] };
      }
      if (sql.includes('SELECT * FROM USERS WHERE EMAIL=$1')) {
        const user = state.users.find(u => u.email === params[0]);
        return { rows: user ? [user] : [] };
      }
      if (sql.includes('SELECT ID, EMAIL, FULL_NAME FROM USERS WHERE ID=$1')) {
        const user = state.users.find(u => u.id === params[0]);
        return { rows: user ? [user] : [] };
      }

      // --- PIPELINES ---
      if (sql.includes('SELECT P.*') && sql.includes('FROM PIPELINES')) {
        return { rows: state.pipelines };
      }
      if (sql.includes('INSERT INTO PIPELINES')) {
        const p = { id: uuidv4(), user_id: params[0], name: params[1], description: params[2], config: params[3], is_active: true, created_at: new Date(), updated_at: new Date() };
        state.pipelines.push(p);
        return { rows: [p] };
      }
      if (sql.includes('SELECT * FROM PIPELINES WHERE ID=$1')) {
        const p = state.pipelines.find(p => p.id === params[0]);
        return { rows: p ? [p] : [] };
      }
      if (sql.includes('UPDATE PIPELINES SET')) {
        const p = state.pipelines.find(p => p.id === params[4]);
        if (p) {
          if (params[0]) p.name = params[0];
          if (params[1]) p.description = params[1];
          if (params[2]) p.config = typeof params[2] === 'string' ? JSON.parse(params[2]) : params[2];
          if (params[3] !== undefined) p.is_active = params[3];
          p.updated_at = new Date();
        }
        return { rows: p ? [p] : [] };
      }
      if (sql.includes('DELETE FROM PIPELINES WHERE ID=$1')) {
        state.pipelines = state.pipelines.filter(p => p.id !== params[0]);
        return { rows: [] };
      }

      // --- RUNS ---
      if (sql.includes('INSERT INTO RUNS')) {
        const r = { id: uuidv4(), pipeline_id: params[0], user_id: params[1], input: params[2], status: params[3], created_at: new Date() };
        state.runs.push(r);
        return { rows: [r] };
      }
      if (sql.includes('UPDATE RUNS SET STATUS=$1')) {
        const r = state.runs.find(r => r.id === params[1]);
        if (r) { r.status = params[0]; r.started_at = new Date(); }
        return { rows: [r] };
      }
      if (sql.includes('UPDATE RUNS SET STATUS=\'COMPLETED\'')) {
        const r = state.runs.find(r => r.id === params[2]);
        if (r) { r.status = 'completed'; r.output = params[0]; r.steps = params[1]; r.completed_at = new Date(); }
        return { rows: [r] };
      }
      if (sql.includes('UPDATE RUNS SET STATUS=\'FAILED\'')) {
        const r = state.runs.find(r => r.id === params[1]);
        if (r) { r.status = 'failed'; r.error = params[0]; r.completed_at = new Date(); }
        return { rows: [r] };
      }
      if (sql.includes('SELECT R.*') && sql.includes('FROM RUNS') && sql.includes('WHERE R.ID=$1')) {
        const matches = state.runs.filter(r => r.id === params[0]).map(r => ({ ...r, pipeline_name: state.pipelines.find(p => p.id === r.pipeline_id)?.name || 'Unknown', pipeline_config: state.pipelines.find(p => p.id === r.pipeline_id)?.config || {} }));
        return { rows: matches };
      }
      if (sql.includes('SELECT R.*') && sql.includes('FROM RUNS')) {
        let results = state.runs;
        if (sql.includes('R.PIPELINE_ID=$2')) {
          results = results.filter(r => r.pipeline_id === params[1]);
        }
        return { rows: results.map(r => ({ ...r, pipeline_name: state.pipelines.find(p => p.id === r.pipeline_id)?.name || 'Unknown' })) };
      }

      logger.warn(`Uncaught Mock Query: ${text}`);
      return { rows: [] };
    }
  },
  pool,
};


