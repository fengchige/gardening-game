// Four Seasons Garden — a tiny static server for local testing only.
// Serves game/ at http://localhost:8080 (and screenshots/ for a quick look).
// Run: node serve.ts

import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  // The web root is game/ (so ./src/main.js resolves); screenshots/ is served too.
  const rel = url === '/' ? 'index.html' : url.replace(/^\//, '');
  const base = rel.startsWith('screenshots/') ? here : join(here, 'game');
  const file = rel.startsWith('screenshots/') ? join(here, rel) : join(here, 'game', rel);
  if (!file.startsWith(base) || !existsSync(file)) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found\n');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});

server.listen(8080, () => {
  console.log('Four Seasons Garden at http://localhost:8080 (game at /, shots at /?shot=cover&seed=1)');
});
