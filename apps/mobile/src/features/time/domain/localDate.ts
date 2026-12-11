/**
 * Local calendar days (CLAUDE.md: dates are stored as ISO-8601 UTC; a "day" is evaluated in the time zone of the
 * plant's location). Pure: the instant always comes in as a parameter, the clock is never read here.
 */

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    formatters.set(timeZone, f);
  }
  return f;
}

type Parts = { year: number; month: number; day: number; hour: number; minute: number };

function partsIn(instant: Date, timeZone: string): Parts {
  const out: Record<string, number> = {};
  for (const p of formatterFor(timeZone).formatToParts(instant)) {
    if (p.type !== 'literal') out[p.type] = Number(p.value);
  }
  return { year: out.year ?? 0, month: out.month ?? 0, day: out.day ?? 0, hour: out.hour ?? 0, minute: out.minute ?? 0 };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD of `instant` as seen in `timeZone`. */
export function localDateIn(instant: Date, timeZone: string): string {
  const p = partsIn(instant, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** Local day of a stored ISO-8601 UTC timestamp, or null. */
export function localDateOfIso(iso: string | null | undefined, timeZone: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : localDateIn(d, timeZone);
}

/** Minutes since local midnight of `instant` in `timeZone` (for greetings and quiet hours). */
export function localMinutesIn(instant: Date, timeZone: string): number {
  const p = partsIn(instant, timeZone);
  return p.hour * 60 + p.minute;
}

/** "HH:mm" → minutes since midnight; throws on malformed input (validated at the settings boundary). */
export function parseClock(hhmm: string): number {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  if (!m) throw new Error(`Invalid clock time: ${hhmm}`);
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * UTC instant of a local wall-clock time on a local date in `timeZone`. Handles DST: a time skipped by a
 * spring-forward gap moves to the first valid minute after it.
 */
export function instantAtLocal(date: string, minutes: number, timeZone: string): Date {
  const [y, mo, d] = date.split('-').map(Number) as [number, number, number];
  const wanted = Date.UTC(y, mo - 1, d, Math.floor(minutes / 60), minutes % 60);
  // Two passes of offset correction converge for every real-world zone.
  let guess = wanted;
  for (let i = 0; i < 2; i++) {
    const p = partsIn(new Date(guess), timeZone);
    const seen = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    guess += wanted - seen;
  }
  const p = partsIn(new Date(guess), timeZone);
  const seen = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  if (seen < wanted) guess += wanted - seen; // landed before a DST gap: move forward
  return new Date(guess);
}

export type DayPart = 'morning' | 'afternoon' | 'evening';

/** Greeting bucket by local time (Hoy: "Buenos días"…). */
export function dayPart(minutes: number): DayPart {
  if (minutes >= 5 * 60 && minutes < 12 * 60) return 'morning';
  if (minutes >= 12 * 60 && minutes < 19 * 60) return 'afternoon';
  return 'evening';
}
