// Servidor estático mínimo para probar el build de la PWA tal como queda en GitHub Pages:
// http://localhost:8090/nutrica/   (rutas desconocidas → 404.html, igual que Pages)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const dist = path.resolve(import.meta.dirname, '../../dist');
const port = Number(process.env.PORT || 8090);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.css': 'text/css' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/' || url.pathname === '/nutrica') { res.writeHead(302, { Location: '/nutrica/' }); return res.end(); }
  if (!url.pathname.startsWith('/nutrica/')) { res.writeHead(404); return res.end('404'); }
  let rel = decodeURIComponent(url.pathname.slice('/nutrica/'.length)) || 'index.html';
  let file = path.join(dist, rel);
  if (!file.startsWith(dist)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  let status = 200;
  if (!fs.existsSync(file)) { file = path.join(dist, '404.html'); status = 404; }
  res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`NUTRICA PWA en http://localhost:${port}/nutrica/`));
