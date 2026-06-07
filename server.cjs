// YASS-SHOP Backend Server — CommonJS (max compatibility)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DIST_DIR = path.join(__dirname, 'dist');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const RESOURCES = ['users', 'products', 'orders', 'rooms', 'messages', 'transactions', 'notifications', 'verifications'];

function readJSON(name) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name + '.json'), 'utf8'));
  } catch (e) {
    return [];
  }
}

function writeJSON(name, data) {
  fs.writeFileSync(path.join(DATA_DIR, name + '.json'), JSON.stringify(data, null, 2), 'utf8');
}

function mergeById(existing, incoming) {
  const map = {};
  existing.forEach(function(item) {
    if (item && item.id) map[item.id] = item;
  });
  incoming.forEach(function(item) {
    if (item && item.id) map[item.id] = item;
  });
  return Object.keys(map).map(function(id) { return map[id]; });
}

function parseBody(req, callback) {
  let body = '';
  req.on('data', function(chunk) { body += chunk; });
  req.on('end', function() {
    try {
      callback(JSON.parse(body));
    } catch (e) {
      callback(null);
    }
  });
}

function sendJSON(res, data, status) {
  res.writeHead(status || 200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function setHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function serveFile(res, filePath) {
  try {
    if (!fs.existsSync(filePath)) throw new Error('not found');
    const ext = path.extname(filePath).toLowerCase();
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(content);
  } catch (e) {
    // SPA fallback
    const indexPath = path.join(DIST_DIR, 'index.html');
    try {
      if (!fs.existsSync(indexPath)) throw new Error('no index');
      const index = fs.readFileSync(indexPath);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(index);
    } catch (e2) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('YASS-SHOP: Build not found. Run npm run build first.');
    }
  }
}

const server = http.createServer(function(req, res) {
  setHeaders(res);

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  let pathname;
  try {
    const u = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    pathname = u.pathname;
  } catch (e) {
    pathname = '/';
  }

  // ── API ──
  if (pathname.startsWith('/api/')) {
    const parts = pathname.split('/').filter(Boolean);
    const resource = parts[1];
    const id = parts[2];

    // Health
    if (resource === 'health') {
      return sendJSON(res, {
        ok: true,
        time: Date.now(),
        dist: fs.existsSync(DIST_DIR),
        index: fs.existsSync(path.join(DIST_DIR, 'index.html'))
      });
    }

    // Full sync GET
    if (resource === 'sync' && req.method === 'GET') {
      const data = {};
      RESOURCES.forEach(function(r) { data[r] = readJSON(r); });
      return sendJSON(res, data);
    }

    // Full sync POST
    if (resource === 'sync' && req.method === 'POST') {
      parseBody(req, function(body) {
        if (!body) return sendJSON(res, { error: 'Invalid body' }, 400);
        RESOURCES.forEach(function(r) {
          if (body[r] && Array.isArray(body[r])) {
            // Merge instead of replacing, so phone and PC never overwrite each other's data.
            const existing = readJSON(r);
            writeJSON(r, mergeById(existing, body[r]));
          }
        });
        sendJSON(res, { ok: true });
      });
      return;
    }

    if (RESOURCES.indexOf(resource) === -1) {
      return sendJSON(res, { error: 'Invalid resource' }, 400);
    }

    // GET
    if (req.method === 'GET') {
      const items = readJSON(resource);
      if (id) {
        const item = items.find(function(i) { return i.id === id; });
        return sendJSON(res, item || null, item ? 200 : 404);
      }
      return sendJSON(res, items);
    }

    // POST
    if (req.method === 'POST') {
      parseBody(req, function(body) {
        if (!body) return sendJSON(res, { error: 'Invalid body' }, 400);
        let items = readJSON(resource);
        const idx = items.findIndex(function(i) { return i.id === body.id; });
        if (idx >= 0) {
          items[idx] = body;
        } else {
          items.push(body);
        }
        writeJSON(resource, items);
        sendJSON(res, body, idx >= 0 ? 200 : 201);
      });
      return;
    }

    // PUT
    if (req.method === 'PUT' && id) {
      parseBody(req, function(body) {
        if (!body) return sendJSON(res, { error: 'Invalid body' }, 400);
        const items = readJSON(resource);
        const idx = items.findIndex(function(i) { return i.id === id; });
        if (idx === -1) return sendJSON(res, { error: 'Not found' }, 404);
        items[idx] = body;
        writeJSON(resource, items);
        sendJSON(res, body);
      });
      return;
    }

    // DELETE
    if (req.method === 'DELETE' && id) {
      let items = readJSON(resource);
      items = items.filter(function(i) { return i.id !== id; });
      writeJSON(resource, items);
      return sendJSON(res, { ok: true });
    }

    sendJSON(res, { error: 'Method not allowed' }, 405);
    return;
  }

  // ── Static / SPA ──
  let filePath = path.join(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
  serveFile(res, filePath);
});

server.listen(PORT, '0.0.0.0', function() {
  console.log('=================================');
  console.log('  YASS-SHOP Server');
  console.log('  Port: ' + PORT);
  console.log('  Dist: ' + DIST_DIR);
  console.log('  Exists: ' + fs.existsSync(DIST_DIR));
  console.log('  Index: ' + fs.existsSync(path.join(DIST_DIR, 'index.html')));
  console.log('=================================');
});
