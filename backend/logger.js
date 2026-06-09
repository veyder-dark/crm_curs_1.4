import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOGS_ROOT = path.join(__dirname, 'логи');
const TYPES = {
  action: 'действия',
  system: 'система',
  error: 'ошибки'
};

function ensureDirs() {
  if (!fs.existsSync(LOGS_ROOT)) {
    fs.mkdirSync(LOGS_ROOT, { recursive: true });
  }
  for (const sub of Object.values(TYPES)) {
    const dir = path.join(LOGS_ROOT, sub);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function now() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function typeToDir(type) {
  const sub = TYPES[type];
  if (!sub) throw new Error(`Unknown log type: ${type}`);
  return path.join(LOGS_ROOT, sub);
}

function write(type, level, message, meta = {}) {
  try {
    ensureDirs();
    const dir = typeToDir(type);
    const file = path.join(dir, `${today()}.log`);
    const metaStr = Object.keys(meta).length ? ' | ' + JSON.stringify(meta) : '';
    const line = `[${now()}] [${level}] ${message}${metaStr}\n`;
    fs.appendFileSync(file, line, 'utf8');
  } catch (e) {
    console.error('Logger error:', e.message);
  }
}

export function logAction(message, meta = {}) {
  write('action', 'INFO', message, meta);
}

export function logSystem(message, meta = {}) {
  write('system', 'INFO', message, meta);
  console.log(`[SYSTEM] ${message}`);
}

export function logError(message, error = null, meta = {}) {
  const errMeta = error ? { ...meta, error: error.message, stack: error.stack } : meta;
  write('error', 'ERROR', message, errMeta);
  console.error(`[ERROR] ${message}`, error?.message || '');
}

export function getLogTypeList(type) {
  try {
    const dir = typeToDir(type);
    if (!fs.existsSync(dir)) return [];
    const files = fs.readdirSync(dir)
      .filter(f => f.endsWith('.log'))
      .map(f => {
        const full = path.join(dir, f);
        const stat = fs.statSync(full);
        return {
          name: f,
          date: f.replace('.log', ''),
          size: stat.size,
          modified: stat.mtime.toISOString()
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
    return files;
  } catch (e) {
    return [];
  }
}

export function readLogFile(type, date) {
  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error('Invalid date format (YYYY-MM-DD required)');
    }
    const file = path.join(typeToDir(type), `${date}.log`);
    if (!fs.existsSync(file)) {
      return null;
    }
    return fs.readFileSync(file, 'utf8');
  } catch (e) {
    logError('Failed to read log file', e, { type, date });
    return null;
  }
}

ensureDirs();
logSystem('Logger initialized', { root: LOGS_ROOT });
