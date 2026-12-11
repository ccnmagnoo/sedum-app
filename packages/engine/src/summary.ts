/** Water reserve for the pot gauge: 1 = just watered, 0 = due (SPECS 6.13). */
export function reserveFraction(depletionMm: number, rawMm: number): number {
  if (!(rawMm > 0)) return 0;
  return Math.round(Math.max(0, Math.min(1, 1 - depletionMm / rawMm)) * 100) / 100;
}

export type ReserveLevel = 'high' | 'medium' | 'low';
/** UI words, never percentages: high > 0.66, medium 0.33–0.66, low < 0.33. */
export function reserveLevel(fraction: number): ReserveLevel {
  if (fraction > 0.66) return 'high';
  if (fraction >= 0.33) return 'medium';
  return 'low';
}

export type RoundSummary = { plants: number; totalMl: number; minutes: number };

/** "Today's round": 60 s setup + 30 s per plant (REQ-WAT-09). */
export function roundSummary(volumesMl: readonly number[]): RoundSummary {
  const n = volumesMl.length;
  return {
    plants: n,
    totalMl: Math.round(volumesMl.reduce((s, v) => s + v, 0)),
    minutes: n > 0 ? Math.ceil((60 + 30 * n) / 60) : 0,
  };
}
