#!/usr/bin/env node
/**
 * 线代速刷 · 零依赖 Node 服务
 *  - 静态托管 index.html / assets
 *  - 可选匿名云同步：GET/PUT /api/sync/:code（按同步码存取学习进度 JSON）
 *  - 健康检查：GET /api/health
 * 用法：node server.mjs  （默认 http://localhost:8787）
 * 环境变量：PORT、HOST、DATA_DIR
 */
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.dirname(__filename);
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data', 'sync');
const MAX_BODY = 1024 * 1024; // 1 MB
const CODE_RE = /^[A-Z0-9-]{4,24}$/;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2'
};

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}
function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Access-Control-Allow-Origin': '*',
    ...headers
  });
  res.end(body);
}
function sendJson(res, status, obj, headers = {}) {
  send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
}
function normCode(raw) {
  let code = '';
  try { code = decodeURIComponent(raw || ''); } catch { code = raw || ''; }
  return code.trim().toUpperCase();
}
function validCode(code) { return CODE_RE.test(code); }
function syncFile(code) { return path.join(DATA_DIR, code + '.json'); }

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error('payload_too_large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function handleApi(req, res, pathname) {
  // CORS 预检
  if (req.method === 'OPTIONS') {
    send(res, 204, '', {
      'Access-Control-Allow-Methods': 'GET,PUT,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400'
    });
    return true;
  }
  if (pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, service: 'linalg-sprint-sync', version: '1.0.0', time: Date.now() });
    return true;
  }
  const m = pathname.match(/^\/api\/sync\/([^/]+)$/);
  if (!m) return false;
  const code = normCode(m[1]);
  if (!validCode(code)) { sendJson(res, 400, { ok: false, error: 'invalid_code' }); return true; }
  const file = syncFile(code);
  if (req.method === 'GET') {
    try {
      const raw = await fs.readFile(file, 'utf8');
      const obj = JSON.parse(raw);
      sendJson(res, 200, { ok: true, code, updatedAt: obj.updatedAt || 0, data: obj.data || {} });
    } catch (e) {
      if (e.code === 'ENOENT') sendJson(res, 404, { ok: false, error: 'not_found' });
      else { log('sync read error', e.message); sendJson(res, 500, { ok: false, error: 'read_error' }); }
    }
    return true;
  }
  if (req.method === 'PUT' || req.method === 'POST') {
    try {
      const text = await readBody(req);
      let body;
      try { body = JSON.parse(text); } catch { sendJson(res, 400, { ok: false, error: 'invalid_json' }); return true; }
      if (!body || typeof body !== 'object' || !body.data || typeof body.data !== 'object') {
        sendJson(res, 400, { ok: false, error: 'missing_data' }); return true;
      }
      if (text.length > MAX_BODY) { sendJson(res, 413, { ok: false, error: 'payload_too_large' }); return true; }
      await fs.mkdir(DATA_DIR, { recursive: true });
      const record = { code, updatedAt: Date.now(), data: body.data };
      const tmp = file + '.' + process.pid + '.' + Date.now() + '.tmp';
      await fs.writeFile(tmp, JSON.stringify(record), 'utf8');
      await fs.rename(tmp, file);
      sendJson(res, 200, { ok: true, code, updatedAt: record.updatedAt, bytes: Buffer.byteLength(JSON.stringify(record)) });
    } catch (e) {
      if (e.status === 413) { sendJson(res, 413, { ok: false, error: 'payload_too_large' }); return true; }
      log('sync write error', e.message);
      sendJson(res, 500, { ok: false, error: 'write_error' });
    }
    return true;
  }
  sendJson(res, 405, { ok: false, error: 'method_not_allowed' }, { Allow: 'GET,PUT,POST,OPTIONS' });
  return true;
}

async function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method Not Allowed', { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET,HEAD' });
    return;
  }
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { send(res, 400, 'Bad Request', { 'Content-Type': 'text/plain; charset=utf-8' }); return; }
  if (rel === '/' || rel === '') rel = '/index.html';
  // 阻止目录穿越与隐藏文件
  const normalized = path.posix.normalize(rel.replace(/\\/g, '/'));
  if (normalized.includes('..') || /\/\./.test(normalized) || normalized === '/server.mjs' || normalized === '/package.json' || normalized.startsWith('/data/') || normalized.startsWith('/tools/')) {
    send(res, 404, 'Not Found', { 'Content-Type': 'text/plain; charset=utf-8' });
    return;
  }
  let file = path.join(ROOT, normalized);
  if (!file.startsWith(ROOT + path.sep) && file !== ROOT) { send(res, 404, 'Not Found', { 'Content-Type': 'text/plain; charset=utf-8' }); return; }
  try {
    let st = await fs.stat(file);
    if (st.isDirectory()) { file = path.join(file, 'index.html'); st = await fs.stat(file); }
    const ext = path.extname(file).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': (ext === '.html' || ext === '.webmanifest' || path.basename(file) === 'sw.js') ? 'no-cache' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff'
    };
    res.writeHead(200, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    const buf = await fs.readFile(file);
    res.end(buf);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'ENOTDIR') {
      send(res, 404, '<!doctype html><meta charset="utf-8"><title>404</title><body style="font-family:system-ui;padding:40px"><h1>404</h1><p>页面不存在，<a href="/">回首页</a></p></body>', { 'Content-Type': 'text/html; charset=utf-8' });
    } else {
      log('static error', e.message);
      send(res, 500, 'Internal Server Error', { 'Content-Type': 'text/plain; charset=utf-8' });
    }
  }
}

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  let pathname = '/';
  try {
    const u = new URL(req.url, 'http://localhost');
    pathname = u.pathname;
    if (pathname.startsWith('/api/')) {
      const handled = await handleApi(req, res, pathname);
      if (!handled) sendJson(res, 404, { ok: false, error: 'not_found' });
    } else {
      await serveStatic(req, res, pathname);
    }
  } catch (e) {
    log('unhandled error', e);
    if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'internal_error' });
    else try { res.end(); } catch { /* ignore */ }
  } finally {
    log(req.method, pathname, res.statusCode, (Date.now() - started) + 'ms');
  }
});

server.listen(PORT, HOST, () => {
  log(`线代速刷服务已启动：http://localhost:${PORT}  (DATA_DIR=${DATA_DIR})`);
});
server.on('error', e => {
  if (e.code === 'EADDRINUSE') log(`端口 ${PORT} 被占用，请设置环境变量 PORT 后重试。`);
  else log('server error', e.message);
  process.exit(1);
});
