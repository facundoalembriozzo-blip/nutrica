// Genera src/data/seed/generic-foods.json a partir de los CSV oficiales de USDA FoodData Central.
// Uso: node scripts/seed/build-seed.mjs <carpeta-con-los-csv-descomprimidos>
// Fuentes: https://fdc.nal.usda.gov/download-datasets (SR Legacy 2018-04, FNDDS 2024-10-31). Dominio público (CC0).
import fs from 'node:fs';
import path from 'node:path';
import { CATALOG } from './catalog.mjs';

const root = process.argv[2];
if (!root) throw new Error('Indicá la carpeta con los CSV de FDC');

const NUTRIENTS = {
  1008: 'kcal', 1003: 'protein', 1005: 'carbs', 1004: 'fat', 1079: 'fiber', 2000: 'sugars', 1258: 'satFat', 1093: 'sodium',
  // FNDDS usa los números de nutriente históricos (nutrient_nbr)
  208: 'kcal', 203: 'protein', 205: 'carbs', 204: 'fat', 291: 'fiber', 269: 'sugars', 606: 'satFat', 307: 'sodium',
};
const ML = { cup: 236.588, 'fl oz': 29.5735, tbsp: 14.7868, tsp: 4.92892 };
const LIQUID_CATS = new Set(['Bebidas']);
const LIQUID_IDS = new Set([171265, 171267, 171269, 171413, 172338, 171285]);

function parseCsvLine(l) {
  const o = []; let c = ''; let q = false;
  for (let i = 0; i < l.length; i++) {
    const ch = l[i];
    if (q) { if (ch === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { o.push(c); c = ''; } else c += ch;
  }
  o.push(c); return o;
}
function readCsv(file, onRow) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const head = parseCsvLine(lines[0]);
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const r = parseCsvLine(lines[i]); const o = {};
    head.forEach((h, j) => { o[h] = r[j]; });
    onRow(o);
  }
}

const wanted = new Set(CATALOG.map((c) => String(c.id)));
const foods = {}; const nutr = {}; const portions = {}; const units = {};
for (const d of fs.readdirSync(root)) {
  const dir = path.join(root, d, d);
  if (!fs.existsSync(path.join(dir, 'food.csv'))) continue;
  const dataset = d.includes('sr_legacy') ? 'SR Legacy (2018-04)' : 'FNDDS (2024-10-31)';
  readCsv(path.join(dir, 'measure_unit.csv'), (r) => { units[r.id] = r.name; });
  readCsv(path.join(dir, 'food.csv'), (r) => { if (wanted.has(r.fdc_id)) foods[r.fdc_id] = { desc: r.description, dataset }; });
  readCsv(path.join(dir, 'food_nutrient.csv'), (r) => {
    if (!wanted.has(r.fdc_id)) return; const key = NUTRIENTS[r.nutrient_id]; if (!key) return;
    (nutr[r.fdc_id] ??= {})[key] = Number(r.amount);
  });
  readCsv(path.join(dir, 'food_portion.csv'), (r) => {
    if (!wanted.has(r.fdc_id)) return; const g = Number(r.gram_weight); if (!(g > 0)) return;
    let label = r.portion_description && r.portion_description !== 'Quantity not specified'
      ? r.portion_description
      : `${r.amount || '1'} ${r.modifier || units[r.measure_unit_id] || ''}`.trim();
    if (!label || /not specified/i.test(label) || /^[\d.\s]+$/.test(label) || /quart|gallon/i.test(label)) return;
    (portions[r.fdc_id] ??= []).push({ label, grams: g });
  });
}

// Solo se conservan medidas caseras que se traducen completas; el resto se descarta
// (el usuario siempre puede ingresar gramos). Nunca se muestra una traducción a medias.
const UNIT_ES = {
  'cup (8 fl oz)': ['taza (240 ml)', 'tazas (240 ml)'], cup: ['taza', 'tazas'], tbsp: ['cucharada', 'cucharadas'],
  tsp: ['cucharadita', 'cucharaditas'], 'fl oz': ['onza líquida', 'onzas líquidas'], oz: ['onza', 'onzas'],
  slice: ['rebanada', 'rebanadas'], medium: ['unidad mediana', 'unidades medianas'], large: ['unidad grande', 'unidades grandes'],
  small: ['unidad chica', 'unidades chicas'], piece: ['unidad', 'unidades'], serving: ['porción', 'porciones'],
  'nlea serving': ['porción de etiqueta (EE. UU.)', 'porciones de etiqueta (EE. UU.)'], fruit: ['fruta', 'frutas'],
  patty: ['medallón', 'medallones'], breast: ['pechuga', 'pechugas'], thigh: ['muslo', 'muslos'], link: ['unidad', 'unidades'],
  fillet: ['filet', 'filets'], steak: ['bife', 'bifes'], empanada: ['empanada', 'empanadas'], croissant: ['unidad', 'unidades'],
  egg: ['huevo', 'huevos'], pat: ['porción chica', 'porciones chicas'], stick: ['barra', 'barras'], can: ['lata', 'latas'],
  bottle: ['botella', 'botellas'], sandwich: ['unidad', 'unidades'],
};
const esc = (k) => k.replace(/[()]/g, '\\$&');
const PORTION_RE = new RegExp('^(\\d+(?:\\.\\d+)?)\\s+(' + Object.keys(UNIT_ES).sort((x, y) => y.length - x.length).map(esc).join('|') + ')(?:s|es)?$', 'i');
function translate(label) {
  let m = label.trim().match(PORTION_RE);
  if (!m) {
    // "1 medium (2-5/8" dia)" → "1 unidad mediana": la aclaración entre paréntesis describe tamaño, no cambia la unidad.
    const stripped = label.trim().replace(/\s*\(.*$/, '');
    const m2 = stripped.match(PORTION_RE);
    if (m2 && ['medium', 'large', 'small', 'piece', 'empanada', 'fillet', 'breast', 'thigh', 'fruit', 'slice'].includes(m2[2].toLowerCase())) m = m2;
  }
  if (!m) return null;
  const qty = Number(m[1]); const [one, many] = UNIT_ES[m[2].toLowerCase()];
  return String(qty).replace('.', ',') + ' ' + (qty === 1 ? one : many);
}

function densityOf(id, list) {
  for (const p of list ?? []) {
    const m = p.label.match(/^([\d.\/]+)\s*(cup|fl oz|tbsp|tsp)\b/i);
    if (!m) continue;
    const qty = m[1].includes('/') ? m[1].split('/').reduce((a, b) => Number(a) / Number(b)) : Number(m[1]);
    const ml = qty * ML[m[2].toLowerCase()];
    if (ml > 0) return { gPerMl: +(p.grams / ml).toFixed(4), from: p.label };
  }
  return null;
}

const out = [];
for (const c of CATALOG) {
  const f = foods[c.id]; const n = nutr[c.id];
  if (!f || !n) throw new Error(`FDC ${c.id} no encontrado en los CSV`);
  const per100 = {};
  for (const k of new Set(Object.values(NUTRIENTS))) per100[k] = k in n ? n[k] : null; // null = dato no disponible
  const ps = (portions[c.id] ?? []).slice(0, 10);
  const liquid = LIQUID_CATS.has(c.cat) || LIQUID_IDS.has(c.id);
  const density = liquid ? densityOf(c.id, ps) : null;
  out.push({
    key: `fdc:${c.id}`,
    name: c.es,
    aliases: c.aliases,
    category: c.cat,
    state: c.state,
    match: c.match,
    note: c.note ?? null,
    source: { db: 'usda', dataset: f.dataset, fdcId: c.id, description: f.desc },
    basis: 'g',
    per100,
    density,
    portions: ps.map((p) => ({ label: translate(p.label), grams: p.grams, original: p.label })).filter((p) => p.label),
  });
}
const dest = path.resolve(import.meta.dirname, '../../src/data/seed/generic-foods.json');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 10), license: 'USDA FoodData Central — dominio público (CC0 1.0)', foods: out }, null, 1));
const missing = out.filter((o) => Object.values(o.per100).some((v) => v === null)).map((o) => `${o.name}: ${Object.entries(o.per100).filter(([, v]) => v === null).map(([k]) => k).join(',')}`);
console.log(`OK ${out.length} alimentos → ${dest}`);
console.log('Con nutrientes faltantes (quedan como null, no como 0):\n  ' + missing.join('\n  '));
console.log('Densidades:', out.filter((o) => o.density).map((o) => `${o.name}=${o.density.gPerMl}`).join('; '));
