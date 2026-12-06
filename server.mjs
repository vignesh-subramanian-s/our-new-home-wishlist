import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const DIST_DIR = join(__dirname, 'dist');
const DATA_DIR = join(__dirname, 'data');
const DATA_FILE = join(DATA_DIR, 'registry.json');
const PORT = Number(process.env.PORT || 3001);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

async function readRegistry() {
  if (!existsSync(DATA_FILE)) return null;
  const raw = await readFile(DATA_FILE, 'utf-8');
  return JSON.parse(raw);
}

async function writeRegistry(payload) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(payload, null, 2), 'utf-8');
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) {
        rejectBody(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolveBody(body ? JSON.parse(body) : {});
      } catch {
        rejectBody(new Error('Invalid JSON'));
      }
    });
    req.on('error', rejectBody);
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true });
  }

  if (url.pathname === '/api/registry' && req.method === 'GET') {
    try {
      const data = await readRegistry();
      if (!data) return sendJson(res, 200, { initialized: false });
      return sendJson(res, 200, data);
    } catch {
      return sendJson(res, 500, { error: 'Failed to read registry' });
    }
  }

  if (url.pathname === '/api/registry' && req.method === 'PUT') {
    try {
      const payload = await readBody(req);
      if (!payload || !Array.isArray(payload.items)) {
        return sendJson(res, 400, { error: 'Invalid registry payload' });
      }
      await writeRegistry(payload);
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || 'Bad request' });
    }
  }

  if (url.pathname === '/api/contributions' && req.method === 'POST') {
    try {
      const { itemId, contribution } = await readBody(req);
      const data = await readRegistry();
      if (!data) return sendJson(res, 404, { error: 'Registry not initialized' });

      const item = data.items.find((entry) => entry.id === itemId);
      if (!item) return sendJson(res, 404, { error: 'Item not found' });

      item.contributions = [...(item.contributions || []), contribution];
      await writeRegistry(data);
      return sendJson(res, 201, { ok: true, registry: data });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || 'Invalid contribution' });
    }
  }

  // Serve static production build when dist/ exists
  if (existsSync(DIST_DIR)) {
    const cleanPath = url.pathname === '/' ? '/index.html' : url.pathname;
    const target = resolve(join(DIST_DIR, cleanPath));
    if (target.startsWith(resolve(DIST_DIR))) {
      try {
        const info = await stat(target);
        if (info.isFile()) {
          const content = await readFile(target);
          const mime = MIME_TYPES[extname(target)] || 'application/octet-stream';
          res.writeHead(200, { 'Content-Type': mime });
          return res.end(content);
        }
      } catch {
        // Fallback to index.html for SPA routes
      }
    }

    const indexPath = join(DIST_DIR, 'index.html');
    if (existsSync(indexPath)) {
      const html = await readFile(indexPath);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(html);
    }
  }

  sendJson(res, 404, { error: 'Not found. Run "npm run build" first to serve the frontend.' });
});

server.listen(PORT, () => {
  console.log(`Wedding Wishlist server running at http://localhost:${PORT}`);
});
