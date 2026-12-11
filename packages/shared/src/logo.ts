/**
 * The Sedum mark (SPECS 19.11): a simplified succulent rosette seen from above, three rings of leaves in sage
 * tones, no heavy gradients. Pure geometry shared by the in-app <Logo> and the icon generator, so the app,
 * the store icon and the splash are always the same drawing.
 */

export type LeafTone = 'deep' | 'mid' | 'light';
export type Leaf = { d: string; rotate: number; tone: LeafTone };

/** Fixed brand colors of the mark (the mark does not follow light/dark: it is the same leaf everywhere). */
export const MARK_COLORS = {
  deep: '#3F5B49', // Salvia
  mid: '#6F8F78',
  light: '#A9C7B0',
  canvas: '#F7F4EE', // Lino
  heart: '#F7F4EE',
} as const;

export const MARK_VIEWBOX = 100;
const C = MARK_VIEWBOX / 2;

/**
 * A spoon-shaped leaf from the centre upwards with a soft point: narrow at the base, widest near the tip, so
 * leaves of one ring never overlap where they show (no seam) and the rosette reads plump, not star-like.
 */
function leaf(length: number, width: number): string {
  const tip = C - length;
  const w = width / 2;
  const y = (f: number) => C - length * f;
  return [
    `M${C} ${C}`,
    `C${C - w * 0.2} ${y(0.3)} ${C - w} ${y(0.45)} ${C - w} ${y(0.72)}`,
    `C${C - w} ${y(0.9)} ${C - w * 0.35} ${y(0.97)} ${C} ${tip}`,
    `C${C + w * 0.35} ${y(0.97)} ${C + w} ${y(0.9)} ${C + w} ${y(0.72)}`,
    `C${C + w} ${y(0.45)} ${C + w * 0.2} ${y(0.3)} ${C} ${C}`,
    'Z',
  ].join(' ');
}

const rings: readonly { count: number; length: number; width: number; offset: number; tone: LeafTone }[] = [
  { count: 8, length: 46, width: 24, offset: 0, tone: 'deep' },
  { count: 8, length: 33, width: 17, offset: 22.5, tone: 'mid' },
  { count: 5, length: 20, width: 13, offset: 0, tone: 'light' },
];

/** Leaves from the outer ring inwards (drawing order). */
export const MARK_LEAVES: readonly Leaf[] = rings.flatMap((r) =>
  Array.from({ length: r.count }, (_, i) => ({ d: leaf(r.length, r.width), rotate: r.offset + (360 / r.count) * i, tone: r.tone })),
);

/** The small heart of the rosette. */
export const MARK_HEART = { cx: C, cy: C, r: 2.4 } as const;
/** Fine gap between leaves, drawn as a stroke in the background color. */
export const MARK_GAP = 1.6;

type SvgOptions = {
  size: number;
  /** Fraction of the canvas the rosette occupies (adaptive icons keep it inside the 66 % safe zone). */
  scale?: number;
  background?: string | null;
  /** Single-color silhouette with transparent gaps (Android themed icon, splash on any background). */
  monochrome?: string;
};

/** Standalone SVG for icon generation (scripts only; the app draws the same leaves with react-native-svg). */
export function markSvg({ size, scale = 0.8, background = MARK_COLORS.canvas, monochrome }: SvgOptions): string {
  const s = (size * scale) / MARK_VIEWBOX;
  const t = (size - MARK_VIEWBOX * s) / 2;
  const group = `translate(${t} ${t}) scale(${s})`;
  const leaves = MARK_LEAVES.map(
    (l) => `<path d="${l.d}" transform="rotate(${l.rotate} ${C} ${C})" fill="${monochrome ? 'white' : MARK_COLORS[l.tone]}" stroke="${monochrome ? 'black' : (background ?? MARK_COLORS.canvas)}" stroke-width="${MARK_GAP}" stroke-linejoin="round"/>`,
  ).join('');
  const heart = `<circle cx="${MARK_HEART.cx}" cy="${MARK_HEART.cy}" r="${MARK_HEART.r}" fill="${monochrome ? 'black' : MARK_COLORS.heart}"/>`;
  const bg = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : '';
  if (monochrome) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="black"/><g transform="${group}">${leaves}${heart}</g></mask></defs>${bg}<rect width="${size}" height="${size}" fill="${monochrome}" mask="url(#m)"/></svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg}<g transform="${group}">${leaves}${heart}</g></svg>`;
}
