require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/error');

const authRoutes = require('./routes/auth');
const pipelineRoutes = require('./routes/pipelines');
const runRoutes = require('./routes/runs');
const agentRoutes = require('./routes/agents');

const app = express();

// Security Headers
app.use(helmet());

// Rate Limiting (Relaxed for testing)
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 1000, // 1000 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

app.use(cors({ origin: true, credentials: true }));

app.use(express.json());

// Logging
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

app.use('/api/auth', authRoutes);
app.use('/api/pipelines', pipelineRoutes);
app.use('/api/runs', runRoutes);
app.use('/api/agents', agentRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => logger.info(`Backend running on port ${PORT}`));
