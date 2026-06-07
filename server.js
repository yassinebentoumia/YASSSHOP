// YASS-SHOP Backend Server — ES Module
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DIST_DIR = path.join(__dirname, 'dist');

// Ensure data directory
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// Check dist exists
if (!fs.existsSync(DIST_DIR)) {
  console.error('⚠️  dist/ folder not found! Run "npm run build" first.');
}

const RESOURCES = ['users', 'products', 'orders', 'rooms', 'messages', 'transactions', 'notifications', 'verifications'];

// ── Helpers ──
function readJSON(name) {
  try {
    const raw = fs.readFileSync(path.join(DATA_DIR, name + '.json'), 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeJSON(name, data) {
  const fp = path.join(DATA_DIR, name + '.json');
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), 'utf8');
}

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try { resolve(JSON.parse(body)); }
      catch { resolve(null); }
    });
    req.on('error', () => resolve(null));
  });
}

function sendJSON(res, data, status = 200) {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function serveFile(res, filePath) {
  try {
    if (!fs.existsSync(filePath)) throw new Error('not found');
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch {
    // SPA fallback — serve index.html for any unknown route
    const indexPath = path.join(DIST_DIR, 'index.html');
    try {
      if (!fs.existsSync(indexPath)) throw new Error('no index');
      const index = fs.readFileSync(indexPath);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(index);
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('YASS-SHOP: Build not found. Run "npm run build" first.');
    }
  }
}

// ── Server ──
const server = http.createServer(async (req, res) => {
  // Parse URL safely
  let pathname;
  try {
    const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    pathname = u.pathname;
  } catch {
    pathname = '/';
  }

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  // ── API Routes ──
  if (pathname.startsWith('/api/')) {
    const parts = pathname.split('/').filter(Boolean); // ['api', resource, id?]
    const resource = parts[1];
    const id = parts[2];

    // Health check
    if (resource === 'health') {
      return sendJSON(res, { status: 'ok', timestamp: Date.now(), dist: fs.existsSync(DIST_DIR) });
    }

    // Full sync GET
    if (resource === 'sync' && req.method === 'GET') {
      const data = {};
      for (const r of RESOURCES) data[r] = readJSON(r);
      return sendJSON(res, data);
    }

    // Full sync POST (push entire state)
    if (resource === 'sync' && req.method === 'POST') {
      const body = await parseBody(req);
      if (!body) return sendJSON(res, { error: 'Invalid body' }, 400);
      for (const r of RESOURCES) {
        if (body[r] && Array.isArray(body[r])) writeJSON(r, body[r]);
      }
      return sendJSON(res, { ok: true });
    }

    // Validate resource name
    if (!RESOURCES.includes(resource)) {
      return sendJSON(res, { error: 'Invalid resource: ' + resource }, 400);
    }

    try {
      // GET
      if (req.method === 'GET') {
        const data = readJSON(resource);
        if (id) {
          const item = data.find((i) => i.id === id);
          return sendJSON(res, item || null, item ? 200 : 404);
        }
        return sendJSON(res, data);
      }

      // POST (create or upsert)
      if (req.method === 'POST') {
        const body = await parseBody(req);
        if (!body) return sendJSON(res, { error: 'Invalid body' }, 400);
        let data = readJSON(resource);
        const idx = data.findIndex((i) => i.id === body.id);
        if (idx >= 0) {
          data[idx] = body;
        } else {
          data.push(body);
        }
        writeJSON(resource, data);
        return sendJSON(res, body, idx >= 0 ? 200 : 201);
      }

      // PUT (update)
      if (req.method === 'PUT' && id) {
        const body = await parseBody(req);
        if (!body) return sendJSON(res, { error: 'Invalid body' }, 400);
        const data = readJSON(resource);
        const idx = data.findIndex((i) => i.id === id);
        if (idx === -1) return sendJSON(res, { error: 'Not found' }, 404);
        data[idx] = body;
        writeJSON(resource, data);
        return sendJSON(res, body);
      }

      // DELETE
      if (req.method === 'DELETE' && id) {
        let data = readJSON(resource);
        data = data.filter((i) => i.id !== id);
        writeJSON(resource, data);
        return sendJSON(res, { ok: true });
      }

      sendJSON(res, { error: 'Method not allowed' }, 405);
    } catch (err) {
      console.error('API Error:', err);
      sendJSON(res, { error: 'Internal server error' }, 500);
    }
    return;
  }

  // ── Static Files / SPA ──
  let filePath;
  if (pathname === '/') {
    filePath = path.join(DIST_DIR, 'index.html');
  } else {
    filePath = path.join(DIST_DIR, pathname);
  }
  serveFile(res, filePath);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ YASS-SHOP server running on http://localhost:${PORT}`);
  console.log(`   Dist folder: ${DIST_DIR} (${fs.existsSync(DIST_DIR) ? 'EXISTS' : 'MISSING'})`);
  console.log(`   Data folder: ${DATA_DIR}`);
});
