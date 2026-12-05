/**
 * Isotipo NUTRICA reconstruido en SVG a partir del logo de referencia:
 * letra N protagonista (crema), hoja de nutrición (lima → verde), cinta métrica elíptica
 * que abraza la N (equilibrio y progreso) y destellos de energía.
 *
 * Es la única fuente de verdad del logo: la usan la app (vía SvgXml) y el script que genera
 * los íconos PNG (scripts/brand/generate-assets.ts). Solo sintaxis TypeScript "borrable"
 * para que Node pueda ejecutarlo directamente.
 */

export const BRAND = {
  forest: '#123C2C',
  forestDeep: '#0B2A1E',
  forestLight: '#1E5A40',
  cream: '#F7F5EF',
  lime: '#C7E86A',
  limeDeep: '#8CC63F',
  leafDark: '#4E9A2E',
  coral: '#FF765C',
  ink: '#282B28',
  white: '#FFFFFF',
} as const;

type MarkOptions = {
  /** Color de la N. */
  letter?: string;
  /** Color de la cinta y los destellos. */
  accent?: string;
  /** Color de las marcas de la cinta. */
  ticks?: string;
  /** Versión de un solo color (ícono monocromo de Android / notificaciones). */
  mono?: string;
  /** Mostrar los destellos superiores. */
  sparkles?: boolean;
};

const N_PATH =
  'M332 262 L452 262 L616 498 L632 262 L738 262 L708 718 L590 718 L428 478 L412 718 L300 718 Z';

/** Elipse de la cinta en coordenadas locales (centro 0,0) antes de rotar. */
const RING = { cx: 522, cy: 548, rx: 318, ry: 112, rot: -17 };

function ringArc(half: 'back' | 'front'): string {
  const { rx, ry } = RING;
  // y positivo = abajo. La mitad "front" pasa por abajo (delante de la N).
  return half === 'back'
    ? `M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0`
    : `M ${rx} 0 A ${rx} ${ry} 0 0 1 ${-rx} 0`;
}

function ticks(color: string): string {
  const { rx, ry } = RING;
  const out: string[] = [];
  for (let i = 0; i < 12; i++) {
    const t = ((28 + i * 8.5) * Math.PI) / 180; // recorrido sobre el frente visible de la cinta
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    const len = i % 2 === 0 ? 30 : 20;
    out.push(
      `<line x1="${x.toFixed(1)}" y1="${(y - len / 2).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + len / 2).toFixed(1)}" stroke="${color}" stroke-width="7" stroke-linecap="round"/>`,
    );
  }
  return out.join('');
}

/** Devuelve el contenido interno (sin <svg>) del isotipo, en un lienzo de 1024×1024. */
export function markInner(opts: MarkOptions = {}): string {
  const mono = opts.mono;
  const letter = mono ?? opts.letter ?? BRAND.cream;
  const accent = mono ?? opts.accent ?? BRAND.lime;
  const tickColor = mono ? 'none' : (opts.ticks ?? BRAND.forest);
  const leafFill = mono ?? 'url(#nutricaLeaf)';
  const rib = mono ? BRAND.forest : BRAND.leafDark;
  const t = `translate(${RING.cx} ${RING.cy}) rotate(${RING.rot})`;
  const sparkles =
    opts.sparkles === false
      ? ''
      : `<g stroke="${accent}" stroke-width="30" stroke-linecap="round">
      <line x1="300" y1="150" x2="322" y2="214"/>
      <line x1="208" y1="210" x2="262" y2="258"/>
      <line x1="176" y1="306" x2="242" y2="320"/>
    </g>`;
  return `
  <defs>
    <linearGradient id="nutricaLeaf" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="${BRAND.limeDeep}"/>
      <stop offset="1" stop-color="${BRAND.lime}"/>
    </linearGradient>
  </defs>
  ${sparkles}
  <g transform="${t}"><path d="${ringArc('back')}" fill="none" stroke="${mono ? accent : BRAND.limeDeep}" stroke-width="40" stroke-linecap="butt" opacity="${mono ? 1 : 0.85}"/></g>
  <path d="${N_PATH}" fill="${letter}" stroke="${letter}" stroke-width="34" stroke-linejoin="round"/>
  <path d="M700 300 C 668 176, 770 92, 948 74 C 946 226, 852 300, 712 306 Z" fill="${leafFill}"/>
  <path d="M712 296 C 770 226, 842 158, 918 104" fill="none" stroke="${rib}" stroke-width="13" stroke-linecap="round"/>
  <g transform="${t}">
    <path d="${ringArc('front')}" fill="none" stroke="${accent}" stroke-width="48" stroke-linecap="butt"/>
    ${tickColor === 'none' ? '' : ticks(tickColor)}
  </g>`;
}

/** SVG completo del isotipo con fondo transparente. */
export function markSvg(opts: MarkOptions = {}, size = 1024): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">${markInner(opts)}</svg>`;
}

/**
 * Ícono de app: isotipo sobre verde bosque con una luz suave.
 * `scale` controla qué fracción del lienzo ocupa el isotipo (zona segura).
 */
export function appIconSvg(scale = 0.86, rounded = false, size = 1024): string {
  const off = (1024 * (1 - scale)) / 2;
  const radius = rounded ? 230 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="glow" cx="0.32" cy="0.28" r="0.85">
      <stop offset="0" stop-color="${BRAND.forestLight}"/>
      <stop offset="0.55" stop-color="${BRAND.forest}"/>
      <stop offset="1" stop-color="${BRAND.forestDeep}"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" rx="${radius}" fill="url(#glow)"/>
  <g transform="translate(${off} ${off + 20}) scale(${scale})">${markInner()}</g>
</svg>`;
}
