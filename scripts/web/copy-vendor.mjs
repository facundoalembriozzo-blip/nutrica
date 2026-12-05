// Copia a public/vendor los motores WebAssembly que la PWA sirve desde su propio dominio
// (sin CDN externos): SQLite (sql.js) y el lector de códigos de barras (ZXing).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const dest = path.join(root, 'public/vendor');
fs.mkdirSync(dest, { recursive: true });
const files = [
  ['node_modules/sql.js/dist/sql-wasm.js', 'sql-wasm.js'],
  ['node_modules/sql.js/dist/sql-wasm.wasm', 'sql-wasm.wasm'],
  ['node_modules/barcode-detector/dist/iife/ponyfill.js', 'barcode-ponyfill.js'],
  ['node_modules/zxing-wasm/dist/reader/zxing_reader.wasm', 'zxing_reader.wasm'],
];
for (const [from, to] of files) {
  fs.copyFileSync(path.join(root, from), path.join(dest, to));
  console.log(`vendor/${to}  ${(fs.statSync(path.join(dest, to)).size / 1024).toFixed(0)} KB`);
}
