import express from 'express';
import cors from 'cors';
import { logAction, logSystem, logError, getLogTypeList, readLogFile } from './logger.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    if (req.path !== '/api/health' && res.statusCode >= 400) {
      logError(`HTTP ${res.statusCode} on ${req.method} ${req.path}`, null, {
        method: req.method,
        path: req.path,
        status: res.statusCode,
        duration_ms: ms
      });
    }
  });
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/log/action', (req, res) => {
  try {
    const { action, details, user } = req.body || {};
    if (!action) {
      return res.status(400).json({ error: 'action is required' });
    }
    logAction(action, { ...details, user: user || 'anonymous' });
    res.json({ status: 'ok' });
  } catch (e) {
    logError('Failed to log action', e);
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/logs/:type', (req, res) => {
  try {
    const { type } = req.params;
    if (!['action', 'system', 'error'].includes(type)) {
      return res.status(400).json({ error: 'invalid type' });
    }
    const files = getLogTypeList(type);
    res.json({ type, files });
  } catch (e) {
    logError('Failed to list logs', e, { type: req.params.type });
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/logs/:type/:date', (req, res) => {
  try {
    const { type, date } = req.params;
    if (!['action', 'system', 'error'].includes(type)) {
      return res.status(400).json({ error: 'invalid type' });
    }
    const content = readLogFile(type, date);
    if (content === null) {
      return res.status(404).json({ error: 'log file not found' });
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-${date}.log"`);
    res.send(content);
  } catch (e) {
    logError('Failed to download log', e, { type: req.params.type, date: req.params.date });
    res.status(500).json({ error: e.message });
  }
});

const DADATA_TOKEN = '77b49a5d2eb7fdf47f60c99808266c4cd1fb7393';
const DADATA_SECRET = 'dc01cea713964cc0af0c3f023a02b15cabe09648';

app.post('/api/dadata/party', async (req, res) => {
  try {
    const { query } = req.body;
    const response = await fetch('https://suggestions.dadata.ru/suggestions/api/4_1/rs/findById/party', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': 'Token ' + DADATA_TOKEN
      },
      body: JSON.stringify({ query })
    });
    const data = await response.json();
    res.json(data);
  } catch (e) {
    logError('DaData party error', e);
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/dadata/address', async (req, res) => {
  try {
    const { query } = req.body;
    const response = await fetch('https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest/address', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': 'Token ' + DADATA_TOKEN
      },
      body: JSON.stringify({ query })
    });
    const data = await response.json();
    res.json(data);
  } catch (e) {
    logError('DaData address error', e);
    res.status(500).json({ error: e.message });
  }
});

process.on('uncaughtException', (e) => {
  logError('Uncaught exception', e);
});

process.on('unhandledRejection', (reason) => {
  logError('Unhandled rejection', reason instanceof Error ? reason : new Error(String(reason)));
});

app.listen(PORT, () => {
  logSystem(`Server started on port ${PORT}`, { port: PORT, node: process.version, platform: process.platform });
});
