// Genera todos los recursos gráficos de NUTRICA a partir de src/brand/mark.ts.
// Uso: node scripts/brand/generate-assets.ts   (Node ≥ 23 ejecuta TypeScript borrable)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { BRAND, appIconSvg, markInner, markSvg } from '../../src/brand/mark.ts';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const opentype = require('opentype.js');

const root = path.resolve(import.meta.dirname, '../..');
const out = (p: string) => path.join(root, p);
fs.mkdirSync(out('assets/brand'), { recursive: true });
fs.mkdirSync(out('assets/images'), { recursive: true });

const bold = opentype.parse(fs.readFileSync(out('node_modules/@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf')));
const medium = opentype.parse(fs.readFileSync(out('node_modules/@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf')));

/** Convierte texto a trazados (no depende de fuentes instaladas al renderizar). */
function textPath(font: any, text: string, x: number, y: number, size: number, tracking = 0): { d: string; width: number } {
  let cursor = x;
  const parts: string[] = [];
  const scale = size / font.unitsPerEm;
  for (const ch of text) {
    const g = font.charToGlyph(ch);
    // Serialización propia: toPathData() de opentype.js emite NaN en algunas coordenadas.
    const f = (n: number) => (Math.round(n * 100) / 100).toString();
    for (const c of g.getPath(cursor, y, size).commands as any[]) {
      if (c.type === 'M' || c.type === 'L') parts.push(`${c.type}${f(c.x)} ${f(c.y)}`);
      else if (c.type === 'Q') parts.push(`Q${f(c.x1)} ${f(c.y1)} ${f(c.x)} ${f(c.y)}`);
      else if (c.type === 'C') parts.push(`C${f(c.x1)} ${f(c.y1)} ${f(c.x2)} ${f(c.y2)} ${f(c.x)} ${f(c.y)}`);
      else if (c.type === 'Z') parts.push('Z');
    }
    cursor += g.advanceWidth * scale + tracking;
  }
  return { d: parts.join(' '), width: cursor - x - tracking };
}

function horizontalLogo(onDark: boolean): string {
  const W = 2400, H = 760;
  const word = textPath(bold, 'NUTRICA', 0, 0, 300, 18);
  const tag = textPath(medium, 'MEDÍ TU SALUD', 0, 0, 84, 30);
  const markSize = 640;
  const textX = 60 + markSize + 40;
  const letter = onDark ? BRAND.cream : BRAND.forest;
  const accent = onDark ? BRAND.lime : BRAND.limeDeep;
  const wordD = textPath(bold, 'NUTRICA', textX, 430, 300, 18).d;
  const tagD = textPath(medium, 'MEDÍ TU SALUD', textX + 6, 560, 84, 30).d;
  const width = Math.ceil(textX + Math.max(word.width, tag.width) + 80);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}">
  ${onDark ? `<rect width="${width}" height="${H}" fill="${BRAND.forest}"/>` : ''}
  <g transform="translate(60 60) scale(${markSize / 1024})">${markInner({ letter: onDark ? BRAND.cream : BRAND.forest, ticks: BRAND.forest })}</g>
  <path d="${wordD}" fill="${letter}"/>
  <path d="${tagD}" fill="${accent}"/>
</svg>`.replace(`width="${W}"`, `width="${W}"`);
}

async function png(svg: string, file: string, size: number, height = size) {
  await sharp(Buffer.from(svg), { density: 300 }).resize(size, height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(out(file));
  console.log('  ✓', file);
}

async function main() {
  console.log('Generando recursos NUTRICA…');
  // Vectores fuente
  fs.writeFileSync(out('assets/brand/nutrica-mark.svg'), markSvg());
  fs.writeFileSync(out('assets/brand/nutrica-mark-mono.svg'), markSvg({ mono: BRAND.white, sparkles: true }));
  fs.writeFileSync(out('assets/brand/nutrica-icon.svg'), appIconSvg(0.86, false));
  fs.writeFileSync(out('assets/brand/nutrica-icon-rounded.svg'), appIconSvg(0.86, true));
  const hDark = horizontalLogo(true);
  const hLight = horizontalLogo(false);
  fs.writeFileSync(out('assets/brand/nutrica-logo-horizontal-dark.svg'), hDark);
  fs.writeFileSync(out('assets/brand/nutrica-logo-horizontal-light.svg'), hLight);

  // PNG de marca
  await png(markSvg(), 'assets/brand/nutrica-mark-transparent.png', 1024);
  await png(appIconSvg(0.86, true), 'assets/brand/nutrica-icon-rounded.png', 1024);
  await png(appIconSvg(0.86, false), 'assets/brand/nutrica-icon-square.png', 1024);
  const hw = Number(/width="(\d+)"/.exec(hDark)![1]);
  await png(hDark, 'assets/brand/nutrica-logo-horizontal-dark.png', hw, 760);
  await png(hLight, 'assets/brand/nutrica-logo-horizontal-light.png', hw, 760);

  // Íconos de la app
  await png(appIconSvg(0.86, false), 'assets/images/icon.png', 1024); // iOS: cuadrado sin transparencia (el SO redondea)
  // Android adaptativo: el contenido debe entrar en el círculo seguro (66 % central)
  await png(markSvg(), 'assets/images/android-icon-foreground-raw.png', 1024);
  await sharp(out('assets/images/android-icon-foreground-raw.png')).resize(600, 600).extend({ top: 212, bottom: 212, left: 212, right: 212, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(out('assets/images/android-icon-foreground.png'));
  fs.rmSync(out('assets/images/android-icon-foreground-raw.png'));
  console.log('  ✓ assets/images/android-icon-foreground.png');
  await png(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><defs><radialGradient id="g" cx="0.32" cy="0.28" r="0.85"><stop offset="0" stop-color="${BRAND.forestLight}"/><stop offset="0.55" stop-color="${BRAND.forest}"/><stop offset="1" stop-color="${BRAND.forestDeep}"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#g)"/></svg>`, 'assets/images/android-icon-background.png', 1024);
  await png(markSvg({ mono: BRAND.white }), 'assets/images/android-icon-monochrome-raw.png', 1024);
  await sharp(out('assets/images/android-icon-monochrome-raw.png')).resize(600, 600).extend({ top: 212, bottom: 212, left: 212, right: 212, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(out('assets/images/android-icon-monochrome.png'));
  fs.rmSync(out('assets/images/android-icon-monochrome-raw.png'));
  console.log('  ✓ assets/images/android-icon-monochrome.png');
  // Splash: isotipo + nombre, sobre verde bosque (el fondo lo pone expo-splash-screen)
  const splashWord = textPath(bold, 'NUTRICA', 0, 0, 150, 10);
  const sx = (1024 - splashWord.width) / 2;
  const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <g transform="translate(212 40) scale(0.586)">${markInner()}</g>
    <path d="${textPath(bold, 'NUTRICA', sx, 820, 150, 10).d}" fill="${BRAND.cream}"/>
  </svg>`;
  await png(splash, 'assets/images/splash-icon.png', 1024);
  // Notificaciones Android: silueta blanca sobre transparente
  await png(markSvg({ mono: BRAND.white, sparkles: false }), 'assets/images/notification-icon.png', 96);
  await png(appIconSvg(0.86, true), 'assets/images/favicon.png', 48);
  // PWA (iPhone y Android): íconos en public/icons
  fs.mkdirSync(out('public/icons'), { recursive: true });
  await png(appIconSvg(0.86, false), 'public/icons/apple-touch-icon.png', 180); // iOS: sin transparencia
  await png(appIconSvg(0.86, false), 'public/icons/icon-192.png', 192);
  await png(appIconSvg(0.86, false), 'public/icons/icon-512.png', 512);
  await png(appIconSvg(0.62, false), 'public/icons/maskable-512.png', 512); // zona segura para máscaras
  await png(markSvg({ mono: BRAND.white, sparkles: false }), 'public/icons/badge-96.png', 96);
  // Pantallas de inicio de iOS (apple-touch-startup-image) para tamaños de iPhone habituales
  const splashSizes: [number, number][] = [[1179, 2556], [1290, 2796], [1170, 2532], [1284, 2778], [1125, 2436], [828, 1792], [750, 1334], [1242, 2688], [1206, 2622], [1320, 2868]];
  for (const [w, h] of splashSizes) {
    const m = Math.round(w * 0.42);
    const word = textPath(bold, 'NUTRICA', 0, 0, w * 0.11, w * 0.008);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${BRAND.forest}"/>
      <g transform="translate(${(w - m) / 2} ${h * 0.36 - m / 2}) scale(${m / 1024})">${markInner()}</g>
      <path d="${textPath(bold, 'NUTRICA', (w - word.width) / 2, h * 0.36 + m * 0.62, w * 0.11, w * 0.008).d}" fill="${BRAND.cream}"/>
      <path d="${(() => { const t = textPath(medium, 'MEDÍ TU SALUD', 0, 0, w * 0.035, w * 0.012); return textPath(medium, 'MEDÍ TU SALUD', (w - t.width) / 2, h * 0.36 + m * 0.62 + w * 0.08, w * 0.035, w * 0.012).d; })()}" fill="${BRAND.lime}"/></svg>`;
    await sharp(Buffer.from(svg)).png().toFile(out(`public/icons/splash-${w}x${h}.png`));
  }
  console.log('  ✓ public/icons/* (PWA)');
  console.log('Listo.');
}

main().catch((e) => { console.error(e); process.exit(1); });
