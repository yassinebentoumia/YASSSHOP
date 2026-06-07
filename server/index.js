// YASS-SHOP production server for Render.
// This file exists because Render is currently starting: node server/index.js
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = process.cwd();
const PORT = process.env.PORT || 3000;

const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DIST_CANDIDATES = [
  path.join(ROOT, 'dist'),
  path.join(ROOT, '..', 'dist'),
  path.join(__dirname, '..', 'dist'),
  path.join(__dirname, '..', '..', 'dist'),
];
const DIST_DIR = DIST_CANDIDATES.find((p) => fs.existsSync(path.join(p, 'index.html'))) || path.join(ROOT, 'dist');

const RESOURCES = ['users', 'products', 'orders', 'rooms', 'messages', 'transactions', 'notifications', 'verifications'];

fs.mkdirSync(DATA_DIR, { recursive: true });

function readJSON(name) {
  try {
    const file = path.join(DATA_DIR, `${name}.json`);
    if (!fs.existsSync(file)) return [];
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    console.error(`Read ${name}.json failed:`, error.message);
    return [];
  }
}

function writeJSON(name, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, `${name}.json`);
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function mergeById(existing, incoming) {
  const map = new Map();
  existing.forEach((item) => item && item.id && map.set(item.id, item));
  incoming.forEach((item) => item && item.id && map.set(item.id, item));
  return Array.from(map.values());
}

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 25 * 1024 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : null);
      } catch {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

function sendJSON(res, data, status = 200) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function serveSPA(res, filePath) {
  const indexPath = path.join(DIST_DIR, 'index.html');
  const target = fs.existsSync(filePath) ? filePath : indexPath;

  if (!fs.existsSync(target)) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`YASS-SHOP build not found. DIST_DIR=${DIST_DIR}. Run npm run build first.`);
    return;
  }

  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=31536000, immutable',
  });
  res.end(fs.readFileSync(target));
}

const server = http.createServer(async (req, res) => {
  let pathname = '/';
  try {
    pathname = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`).pathname;
  } catch {
    pathname = '/';
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (pathname.startsWith('/api/')) {
    const [, , resource, id] = pathname.split('/');

    if (resource === 'health') {
      sendJSON(res, {
        ok: true,
        dataDir: DATA_DIR,
        distDir: DIST_DIR,
        index: fs.existsSync(path.join(DIST_DIR, 'index.html')),
        time: Date.now(),
      });
      return;
    }

    if (resource === 'sync' && req.method === 'GET') {
      const data = {};
      RESOURCES.forEach((r) => {
        data[r] = readJSON(r);
      });
      sendJSON(res, data);
      return;
    }

    if (resource === 'sync' && req.method === 'POST') {
      const body = await parseBody(req);
      if (!body) return sendJSON(res, { error: 'Invalid body' }, 400);
      RESOURCES.forEach((r) => {
        if (Array.isArray(body[r])) writeJSON(r, mergeById(readJSON(r), body[r]));
      });
      sendJSON(res, { ok: true });
      return;
    }

    if (!RESOURCES.includes(resource)) {
      sendJSON(res, { error: `Invalid resource: ${resource}` }, 400);
      return;
    }

    if (req.method === 'GET') {
      const items = readJSON(resource);
      if (id) {
        const item = items.find((x) => x.id === id);
        sendJSON(res, item || null, item ? 200 : 404);
      } else {
        sendJSON(res, items);
      }
      return;
    }

    if (req.method === 'POST') {
      const body = await parseBody(req);
      if (!body) return sendJSON(res, { error: 'Invalid body' }, 400);
      const items = readJSON(resource);
      const next = mergeById(items, [body]);
      writeJSON(resource, next);
      sendJSON(res, body, 201);
      return;
    }

    if (req.method === 'PUT' && id) {
      const body = await parseBody(req);
      if (!body) return sendJSON(res, { error: 'Invalid body' }, 400);
      const items = readJSON(resource);
      const index = items.findIndex((x) => x.id === id);
      if (index === -1) return sendJSON(res, { error: 'Not found' }, 404);
      items[index] = body;
      writeJSON(resource, items);
      sendJSON(res, body);
      return;
    }

    if (req.method === 'DELETE' && id) {
      writeJSON(resource, readJSON(resource).filter((x) => x.id !== id));
      sendJSON(res, { ok: true });
      return;
    }

    sendJSON(res, { error: 'Method not allowed' }, 405);
    return;
  }

  const safePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  serveSPA(res, path.join(DIST_DIR, safePath));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('=================================');
  console.log('YASS-SHOP server running');
  console.log(`Port: ${PORT}`);
  console.log(`Data dir: ${DATA_DIR}`);
  console.log(`Dist dir: ${DIST_DIR}`);
  console.log(`Index exists: ${fs.existsSync(path.join(DIST_DIR, 'index.html'))}`);
  console.log('=================================');
});