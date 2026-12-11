import { EngineInputError } from './errors';

export type MeasureKey = 'spray_push' | 'teaspoon' | 'tablespoon' | 'espresso_cup' | 'glass' | 'cup';
export type MeasureUnit = { key: MeasureKey; ml: number; maxCount: number };

/** Household measures (SPECS 6.7). ml are defaults; users can calibrate them. */
export const DEFAULT_UNITS: readonly MeasureUnit[] = [
  { key: 'spray_push', ml: 1, maxCount: 12 },
  { key: 'teaspoon', ml: 5, maxCount: 6 },
  { key: 'tablespoon', ml: 15, maxCount: 6 },
  { key: 'espresso_cup', ml: 60, maxCount: 4 },
  { key: 'glass', ml: 200, maxCount: 3 },
  { key: 'cup', ml: 240, maxCount: 4 },
];
export const FRACTIONS = [0.25, 1 / 3, 0.5, 2 / 3, 0.75] as const;
export const MAX_RELATIVE_ERROR = 0.12;
export const SPRAY_MAX_ML = 12;

export type FriendlyMeasure = { unit: MeasureKey; count: number; shownMl: number; fraction: number; whole: number };

/** Apply user calibration ("my glass holds 250 ml") on top of the defaults. */
export function calibratedUnits(overrides: Partial<Record<MeasureKey, number>> = {}): MeasureUnit[] {
  return DEFAULT_UNITS.map((u) => {
    const ml = overrides[u.key];
    if (ml === undefined) return u;
    if (!(ml > 0 && ml <= 1000)) throw new EngineInputError('Invalid unit calibration', [`${u.key}: ${ml}`]);
    return { ...u, ml };
  });
}

/**
 * Cheapest-to-read household measure that reproduces `ml` within 12 %.
 * cost = whole units + 1 for a half + 1.5 for other fractions (+3 for sprays above 12 ml).
 * Spoons only take whole or half units. Returns null if none fits (UI then shows ml only).
 */
export function friendlyMeasure(ml: number, allowSpray = ml <= SPRAY_MAX_ML, units: readonly MeasureUnit[] = DEFAULT_UNITS): FriendlyMeasure | null {
  if (!(ml > 0) || !Number.isFinite(ml)) throw new EngineInputError('Invalid volume', [`ml: ${ml}`]);
  let best: { cost: number; err: number; m: FriendlyMeasure } | null = null;
  for (const u of units) {
    if (u.key === 'spray_push' && !allowSpray) continue;
    const whole = Math.max(0, Math.floor(ml / u.ml));
    const candidates = [...new Set([Math.max(whole - 1, 0), whole, whole + 1])].sort((a, b) => a - b);
    for (const w of candidates) {
      for (const f of [0, ...FRACTIONS]) {
        const n = w + f;
        if (n <= 0 || n > u.maxCount) continue;
        const err = Math.abs(n * u.ml - ml);
        if (err / ml > MAX_RELATIVE_ERROR) continue;
        if ((u.key === 'teaspoon' || u.key === 'tablespoon') && f !== 0 && f !== 0.5) continue;
        const cost = w + (f === 0 ? 0 : f === 0.5 ? 1 : 1.5) + (u.key === 'spray_push' && ml > SPRAY_MAX_ML ? 3 : 0);
        if (best === null || cost < best.cost || (cost === best.cost && err < best.err)) {
          best = { cost, err, m: { unit: u.key, count: Math.round(n * 100) / 100, shownMl: Math.round(n * u.ml), fraction: f, whole: w } };
        }
      }
    }
  }
  return best?.m ?? null;
}
