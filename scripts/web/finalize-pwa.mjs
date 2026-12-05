// Post-proceso del build web (dist/): metadatos PWA/iOS, lista de precarga del Service Worker,
// 404.html para rutas profundas en GitHub Pages y .nojekyll (para servir la carpeta _expo).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const dist = path.join(root, 'dist');
const BASE = '/nutrica/';

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : [path.relative(dist, p).split(path.sep).join('/')];
  });
}

// 1) <head>: manifest, ícono de iOS, modo app, color, safe-area y pantallas de inicio
const splash = [
  [1179, 2556, 393, 852, 3], [1290, 2796, 430, 932, 3], [1170, 2532, 390, 844, 3], [1284, 2778, 428, 926, 3],
  [1125, 2436, 375, 812, 3], [828, 1792, 414, 896, 2], [750, 1334, 375, 667, 2], [1242, 2688, 414, 896, 3],
  [1206, 2622, 402, 874, 3], [1320, 2868, 440, 956, 3],
];
const head = [
  `<link rel="manifest" href="${BASE}manifest.json">`,
  `<link rel="apple-touch-icon" href="${BASE}icons/apple-touch-icon.png">`,
  `<meta name="apple-mobile-web-app-capable" content="yes">`,
  `<meta name="mobile-web-app-capable" content="yes">`,
  `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`,
  `<meta name="apple-mobile-web-app-title" content="NUTRICA">`,
  `<meta name="application-name" content="NUTRICA">`,
  `<meta name="description" content="NUTRICA — Medí tu salud. Registro de alimentación con datos nutricionales reales.">`,
  `<meta name="format-detection" content="telephone=no">`,
  ...splash.map(([w, h, cw, ch, r]) => `<link rel="apple-touch-startup-image" media="(device-width: ${cw}px) and (device-height: ${ch}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)" href="${BASE}icons/splash-${w}x${h}.png">`),
  `<style>html,body{background:#123C2C}body{overscroll-behavior:none}</style>`,
].join('\n    ');

const indexPath = path.join(dist, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
if (!html.includes('rel="manifest"')) html = html.replace('</head>', `    ${head}\n  </head>`);
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no">');
html = html.replace(/<html lang="[^"]*"/, '<html lang="es-AR"');
html = html.replace(/<title>[^<]*<\/title>/, '<title>NUTRICA — Medí tu salud</title>');
fs.writeFileSync(indexPath, html);
fs.copyFileSync(indexPath, path.join(dist, '404.html'));
fs.writeFileSync(path.join(dist, '.nojekyll'), '');

// 2) Service Worker: precarga de todo lo necesario para abrir sin conexión (sin las pantallas de inicio)
const files = walk(dist).filter((f) => !/^(sw\.js|404\.html|\.nojekyll)$/.test(f) && !/icons\/splash-/.test(f) && !f.endsWith('.map'));
const precache = ['', ...files];
const hash = crypto.createHash('sha256');
for (const f of files) hash.update(f).update(fs.readFileSync(path.join(dist, f)));
const version = hash.digest('hex').slice(0, 12);
const swPath = path.join(dist, 'sw.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace('__NUTRICA_VERSION__', version).replace('/*__PRECACHE__*/[]', JSON.stringify(precache));
fs.writeFileSync(swPath, sw);
const size = files.reduce((s, f) => s + fs.statSync(path.join(dist, f)).size, 0);
console.log(`PWA lista: ${files.length} archivos precargados (${(size / 1048576).toFixed(1)} MB), versión ${version}`);
