import type { Profile } from './params';

/**
 * Move the due day n (days after the last watering) to the nearest routine weekday inside the
 * profile tolerance (SPECS 6.13). weekday: Monday = 0 … Sunday = 6. No candidate => n unchanged.
 * Ties go to the profile's safe side (later for succulents/cacti, earlier for foliage/ferns).
 */
export function snapToRoutine(n: number, lastWeekday: number, routine: ReadonlySet<number>, profile: Profile): number {
  if (routine.size === 0) return n;
  const lo = Math.max(profile.minDays, n - profile.tolEarly);
  const hi = Math.min(n + profile.tolLate, profile.maxDays);
  let best: number | undefined;
  let bestKey: [number, number] = [Infinity, Infinity];
  for (let k = lo; k <= hi; k++) {
    if (!routine.has((lastWeekday + k) % 7)) continue;
    const key: [number, number] = [Math.abs(k - n), k > n === profile.preferLate ? 0 : 1];
    if (key[0] < bestKey[0] || (key[0] === bestKey[0] && key[1] < bestKey[1])) {
      best = k;
      bestKey = key;
    }
  }
  return best ?? n;
}
