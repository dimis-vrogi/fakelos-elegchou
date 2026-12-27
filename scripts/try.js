// Shows dist/ on this computer, the way a web host would.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { KINDS } from '../src/assets.js';

const dist = new URL('../dist/', import.meta.url), port = Number(process.env.PORT || 4000);
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1), file = path === '' || path.endsWith('/') ? path + 'index.html' : path, u = new URL(file, dist);
  const [status, name] = u.href.startsWith(dist.href) && await readFile(u).then(() => true, () => false) ? [200, u] : [404, new URL('404.html', dist)];
  res.writeHead(status, { 'Content-Type': KINDS[name.pathname.split('.').pop()] || { html: 'text/html; charset=utf-8', xml: 'application/xml' }[name.pathname.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(await readFile(name));
}).listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`));
