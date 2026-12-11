import {
  backgroundTokens,
  extraTextPairs,
  minContrast,
  palette,
  textTokens,
  type ColorScheme,
  type ColorToken,
} from './tokens';

/** WCAG 2.x relative luminance of an sRGB hex color (#RRGGBB). */
export function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m?.[1]) throw new Error(`Invalid hex color: ${hex}`);
  const n = Number.parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export type ContrastRow = { scheme: ColorScheme; fg: ColorToken; bg: ColorToken; ratio: number; ok: boolean };

export function contrastReport(): ContrastRow[] {
  const rows: ContrastRow[] = [];
  for (const scheme of ['light', 'dark'] as const) {
    const p = palette[scheme];
    const pairs: (readonly [ColorToken, ColorToken])[] = [
      ...textTokens.flatMap((fg) => backgroundTokens.map((bg) => [fg, bg] as const)),
      ...extraTextPairs,
    ];
    for (const [fg, bg] of pairs) {
      const ratio = contrastRatio(p[fg], p[bg]);
      rows.push({ scheme, fg, bg, ratio, ok: ratio >= minContrast.text });
    }
  }
  return rows;
}
