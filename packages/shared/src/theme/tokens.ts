/**
 * Single source of the visual design (SPECS 19.3–19.5, REQ-UX-01).
 * Components never use literal colors, sizes or fonts: they read these tokens.
 * Changing a color = edit here + run `pnpm design:contrast`.
 */

export type ColorScheme = 'light' | 'dark';

export const palette = {
  light: {
    bg: '#F7F4EE', // Lino
    surface: '#FFFFFF', // Marfil
    surface2: '#EFE9DF', // Arena
    ink: '#2A2A26', // Carbón cálido
    inkMuted: '#5F5E56', // Piedra
    primary: '#3F5B49', // Salvia
    primaryOn: '#FFFFFF',
    primarySoft: '#DCE5DB', // Salvia suave
    water: '#2F6F82', // Rocío
    clay: '#9A4B34', // Arcilla
    ochre: '#8A5F12', // Ocre
    rose: '#9C3F3F', // Rosa seca
  },
  dark: {
    bg: '#131713',
    surface: '#1C221E',
    surface2: '#252C27',
    ink: '#ECE9E1',
    inkMuted: '#B5B3AA',
    primary: '#A9C7B0',
    primaryOn: '#12201A',
    primarySoft: '#2B3A30',
    water: '#8CC4D4',
    clay: '#E3A08A',
    ochre: '#E2B65C',
    rose: '#E39A9A',
  },
} as const;

export type ColorToken = keyof (typeof palette)['light'];

/** Hairline = ink at 8 % (light) / 12 % (dark). */
export const hairlineAlpha = { light: 0.08, dark: 0.12 } as const;

export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `${hex}${a}`;
}

export function colors(scheme: ColorScheme) {
  const p = palette[scheme];
  return { ...p, hairline: withAlpha(p.ink, hairlineAlpha[scheme]) };
}
export type Colors = ReturnType<typeof colors>;

/** Text/background pairs that `pnpm design:contrast` must keep >= 4.5:1. */
export const textTokens = ['ink', 'inkMuted', 'primary', 'water', 'clay', 'ochre', 'rose'] as const;
export const backgroundTokens = ['bg', 'surface', 'surface2'] as const;
export const extraTextPairs: readonly (readonly [ColorToken, ColorToken])[] = [
  ['primaryOn', 'primary'],
  ['primary', 'primarySoft'],
  ['ink', 'primarySoft'],
];

/** 4 pt grid (19.5). */
export const space = { none: 0, xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 48 } as const;
export const layout = {
  screenGutter: 20,
  cardGap: 12,
  maxContentWidth: 640,
  minTouchTarget: 48,
  hairlineWidth: 1,
} as const;

/** Fixed component sizes (photo thumbnails, hero photo, pot gauge, icons). */
export const size = { icon: 20, gauge: 44, thumb: 56, hero: 280 } as const;

export const radius = { card: 24, sheet: 28, photo: 20, chip: 12, pill: 999 } as const;

/** Font families: loaded in the app with expo-font (Fraunces + DM Sans, SIL OFL). */
export const fontFamily = {
  display: 'Fraunces_500Medium',
  displaySemi: 'Fraunces_600SemiBold',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodySemi: 'DMSans_600SemiBold',
} as const;

/** Type scale (size/line height, 19.4). Fraunces only from 20 pt up. */
export const typeScale = {
  display: { fontFamily: fontFamily.display, fontSize: 34, lineHeight: 40 },
  title: { fontFamily: fontFamily.display, fontSize: 24, lineHeight: 30 },
  headline: { fontFamily: fontFamily.bodySemi, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fontFamily.body, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fontFamily.bodyMedium, fontSize: 16, lineHeight: 24 },
  callout: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fontFamily.body, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: fontFamily.bodySemi, fontSize: 12, lineHeight: 16, letterSpacing: 1 },
} as const;
export type TypeVariant = keyof typeof typeScale;

/** Motion (19.7). */
export const motion = { fast: 180, base: 240, slow: 320, drop: 600 } as const;

/** iOS soft shadow (19.5): y 4, blur 16, 6 % of ink. Android uses tonal elevation instead. */
export const shadow = { offsetY: 4, blur: 16, opacity: 0.06 } as const;

export const minContrast = { text: 4.5, large: 3 } as const;
