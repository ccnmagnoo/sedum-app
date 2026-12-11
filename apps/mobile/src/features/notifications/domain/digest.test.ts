import { localDateIn, localMinutesIn } from '@/features/time/domain/localDate';
import type { ProjectedWatering } from '@/features/watering/domain/projection';
import { DIGEST_DAYS, deliveryMinutes, inQuietHours, scheduleDigests } from './digest';

const tz = 'America/Santiago';
const item = (plantId: string, date: string, reminder: 'WATER' | 'CHECK' = 'WATER', volumeMl = 100): ProjectedWatering => ({ plantId, date, reminder, volumeMl });
const names = new Map([
  ['a', 'Echeveria'],
  ['b', 'Pothos'],
  ['c', 'Cactus'],
  ['d', 'Aloe'],
]);
const base = { today: '2026-12-05', timeZone: tz, reminderTime: '09:00', quietHours: { start: '22:00', end: '08:00' }, names };

describe('daily digest (SPECS 10)', () => {
  it('one digest per day with plants, at the reminder time, local', () => {
    const now = new Date('2026-12-05T10:00:00Z'); // 07:00 in Santiago
    const out = scheduleDigests({ ...base, now, items: [item('a', '2026-12-05'), item('b', '2026-12-05'), item('c', '2026-12-05'), item('d', '2026-12-05'), item('a', '2026-12-09')] });
    expect(out).toHaveLength(2);
    const first = out[0];
    expect(first).toMatchObject({ date: '2026-12-05', names: ['Echeveria', 'Pothos'], more: 2, totalMl: 400, checkOnly: false });
    expect(localDateIn(first?.at as Date, tz)).toBe('2026-12-05');
    expect(localMinutesIn(first?.at as Date, tz)).toBe(9 * 60);
  });

  it("skips today's digest once its time has passed", () => {
    const now = new Date('2026-12-05T15:00:00Z'); // 12:00 local
    const out = scheduleDigests({ ...base, now, items: [item('a', '2026-12-05'), item('a', '2026-12-08')] });
    expect(out.map((d) => d.date)).toEqual(['2026-12-08']);
  });

  it('stays within 14 days and far below the iOS 64 limit', () => {
    const now = new Date('2026-12-05T10:00:00Z');
    const items = Array.from({ length: 40 }, (_, i) => item('a', `2026-12-${String(5 + (i % 27)).padStart(2, '0')}`));
    const out = scheduleDigests({ ...base, now, items });
    expect(out.length).toBeLessThanOrEqual(DIGEST_DAYS);
    expect(out.every((d) => d.date <= '2026-12-18')).toBe(true);
  });

  it('CHECK-only days use the check wording flag', () => {
    const now = new Date('2026-12-05T10:00:00Z');
    const [d] = scheduleDigests({ ...base, now, items: [item('a', '2026-12-06', 'CHECK')] });
    expect(d?.checkOnly).toBe(true);
  });

  it('never notifies inside quiet hours (REQ-UX-10)', () => {
    expect(inQuietHours(23 * 60, base.quietHours)).toBe(true);
    expect(inQuietHours(7 * 60, base.quietHours)).toBe(true);
    expect(inQuietHours(9 * 60, base.quietHours)).toBe(false);
    expect(inQuietHours(13 * 60, { start: '12:00', end: '14:00' })).toBe(true);
    expect(inQuietHours(13 * 60, { start: '12:00', end: '12:00' })).toBe(false);
    expect(deliveryMinutes('06:30', base.quietHours)).toBe(8 * 60);
    expect(deliveryMinutes('09:00', base.quietHours)).toBe(9 * 60);
  });
});
