/** Household measures (SPECS 6.7). Names are translated in the app (i18n key `units.<key>`). */
export const MEASURE_KEYS = ['spray_push', 'teaspoon', 'tablespoon', 'espresso_cup', 'glass', 'cup'] as const;
export type MeasureKey = (typeof MEASURE_KEYS)[number];

export type UnitSystem = 'metric' | 'imperial';
export const ML_PER_US_FL_OZ = 29.5735;

export function mlToFlOz(ml: number): number {
  return ml / ML_PER_US_FL_OZ;
}
export function cmToIn(cm: number): number {
  return cm / 2.54;
}
export function celsiusToFahrenheit(c: number): number {
  return (c * 9) / 5 + 32;
}

/** Pot presets (Ø × height, cm), SPECS 6.6. */
export const POT_PRESETS = {
  XS: { diameterCm: 5, heightCm: 5 },
  S: { diameterCm: 8, heightCm: 7 },
  M: { diameterCm: 10, heightCm: 9 },
  'M+': { diameterCm: 12, heightCm: 11 },
  L: { diameterCm: 15, heightCm: 14 },
  XL: { diameterCm: 20, heightCm: 18 },
  XXL: { diameterCm: 25, heightCm: 22 },
} as const;
export type PotPreset = keyof typeof POT_PRESETS;
