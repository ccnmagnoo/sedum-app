/** Calendar helpers on plain YYYY-MM-DD strings (the plant's local day, already resolved by the caller). */
const MS_DAY = 86_400_000;

function toUtcMs(date: string): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

export function addDays(date: string, n: number): string {
  return new Date(toUtcMs(date) + n * MS_DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_DAY);
}

/** Monday = 0 … Sunday = 6 (same convention as the reference). */
export function weekday(date: string): number {
  return (new Date(toUtcMs(date)).getUTCDay() + 6) % 7;
}

/** Day of year, 1..366. */
export function dayOfYear(date: string): number {
  return daysBetween(`${date.slice(0, 4)}-01-01`, date) + 1;
}
