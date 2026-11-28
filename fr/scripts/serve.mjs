// Statische server voor de lokale preview (zonder PHP).
//   npm run preview            → bouwt de preview en serveert http://localhost:4173/
//   node scripts/serve.mjs --dir <webroot> --port <n>   (tests)
// Echte 404-status voor onbekende paden. Voor de offerte-API lokaal: zie docs/DEPLOY.md (php -S).
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const opt = name => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const root = path.resolve(opt('dir') || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'preview', 'public_html'));
const port = Number(opt('port') || process.env.PORT || 4173);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.xml': 'application/xml; charset=utf-8', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let p = path.normalize(path.join(root, decodeURIComponent(url.pathname)));
  if (!p.startsWith(root)) { res.writeHead(403).end(); return; }
  if (url.pathname.endsWith('.php') && await stat(p).then(() => true, () => false)) { res.writeHead(501, { 'Content-Type': 'application/json' }).end('{"ok":false,"code":"no_php_preview"}'); return; }
  try {
    const s = await stat(p);
    if (s.isDirectory()) {
      if (!url.pathname.endsWith('/')) { res.writeHead(301, { Location: url.pathname + '/' + url.search }).end(); return; }
      p = path.join(p, 'index.html');
    }
    const body = await readFile(p);
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }).end(body);
  } catch {
    try { res.writeHead(404, { 'Content-Type': types['.html'] }).end(await readFile(path.join(root, '404.html'))); }
    catch { res.writeHead(404).end('404'); }
  }
}).listen(port, () => console.log(`Preview (noindex): http://localhost:${port}/  —  map ${root}`));
