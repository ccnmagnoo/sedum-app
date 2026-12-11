import { addDays } from '@sedum/engine';
import type { QuietHours } from '@/features/settings/domain/settings';
import { instantAtLocal, parseClock } from '@/features/time/domain/localDate';
import type { ProjectedWatering } from '@/features/watering/domain/projection';

/** SPECS 10: one digest per day, 14 days ahead, well below iOS's 64 pending notifications. */
export const DIGEST_DAYS = 14;
export const NAMES_SHOWN = 2;

export type Digest = {
  date: string;
  at: Date;
  plantIds: string[];
  /** First names to show ("Echeveria, Pothos y 2 más"). */
  names: string[];
  more: number;
  totalMl: number;
  /** Every plant that day is a CHECK: use the "check the soil" wording. */
  checkOnly: boolean;
};

export type DigestInput = {
  now: Date;
  today: string;
  timeZone: string;
  reminderTime: string;
  quietHours: QuietHours;
  items: readonly ProjectedWatering[];
  names: ReadonlyMap<string, string>;
};

/** True when `minutes` (since midnight) falls inside quiet hours; windows may cross midnight. */
export function inQuietHours(minutes: number, quiet: QuietHours): boolean {
  const start = parseClock(quiet.start);
  const end = parseClock(quiet.end);
  if (start === end) return false;
  return start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
}

/** Reminder time pushed out of quiet hours to the moment they end (REQ-UX-10). */
export function deliveryMinutes(reminderTime: string, quiet: QuietHours): number {
  const wanted = parseClock(reminderTime);
  return inQuietHours(wanted, quiet) ? parseClock(quiet.end) : wanted;
}

/**
 * Daily digests for the next 14 days. The routine is already applied by the engine (each plan lands on a routine
 * day when its tolerance allows it), so a digest goes out exactly on the days that have plants. Today's digest is
 * skipped if its time has passed. Pure: `now` comes in as a parameter.
 */
export function scheduleDigests(input: DigestInput): Digest[] {
  const minutes = deliveryMinutes(input.reminderTime, input.quietHours);
  const last = addDays(input.today, DIGEST_DAYS - 1);
  const byDay = new Map<string, ProjectedWatering[]>();
  for (const it of input.items) {
    if (it.date < input.today || it.date > last) continue;
    const list = byDay.get(it.date) ?? [];
    list.push(it);
    byDay.set(it.date, list);
  }

  const out: Digest[] = [];
  for (const [date, list] of [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const at = instantAtLocal(date, minutes, input.timeZone);
    if (at.getTime() <= input.now.getTime()) continue;
    const ids = [...new Set(list.map((i) => i.plantId))];
    const names = ids.map((id) => input.names.get(id) ?? '').filter((n) => n.length > 0);
    out.push({
      date,
      at,
      plantIds: ids,
      names: names.slice(0, NAMES_SHOWN),
      more: Math.max(0, ids.length - NAMES_SHOWN),
      totalMl: Math.round(list.reduce((s, i) => s + i.volumeMl, 0)),
      checkOnly: list.every((i) => i.reminder === 'CHECK'),
    });
  }
  return out;
}
