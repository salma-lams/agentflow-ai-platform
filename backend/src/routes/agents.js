const router = require('express').Router();
const auth = require('../middleware/auth');

router.use(auth);

// Available agents catalog
router.get('/', (req, res) => {
  res.json([
    {
      id: 'researcher',
      name: 'Researcher',
      description: 'Searches the web and gathers information on a topic',
      tools: ['web_search'],
      icon: '🔍',
    },
    {
      id: 'coder',
      name: 'Coder',
      description: 'Writes, analyzes, and debugs code',
      tools: ['code_executor'],
      icon: '💻',
    },
    {
      id: 'reviewer',
      name: 'Reviewer',
      description: 'Reviews content, code, or documents for quality and correctness',
      tools: [],
      icon: '✅',
    },
    {
      id: 'summarizer',
      name: 'Summarizer',
      description: 'Condenses long content into clear summaries',
      tools: [],
      icon: '📝',
    },
    {
      id: 'planner',
      name: 'Planner',
      description: 'Breaks down complex tasks into actionable steps',
      tools: [],
      icon: '🗺️',
    },
    {
      id: 'critic',
      name: 'Critic',
      description: 'Evaluates output quality and suggests improvements',
      tools: [],
      icon: '🎯',
    },
  ]);
});

// Available tools catalog
router.get('/tools', (req, res) => {
  res.json([
    { id: 'web_search', name: 'Web Search', description: 'Search the internet for current information' },
    { id: 'code_executor', name: 'Code Executor', description: 'Run Python code and return output' },
    { id: 'file_reader', name: 'File Reader', description: 'Read and parse uploaded files' },
    { id: 'http_caller', name: 'HTTP Caller', description: 'Make HTTP requests to external APIs' },
  ]);
});

module.exports = router;
