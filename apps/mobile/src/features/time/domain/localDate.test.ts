import { dayPart, instantAtLocal, localDateIn, localDateOfIso, localMinutesIn, parseClock } from './localDate';

describe('localDate', () => {
  it('evaluates the day in the plant time zone, not UTC', () => {
    const instant = new Date('2026-03-01T02:30:00Z');
    expect(localDateIn(instant, 'UTC')).toBe('2026-03-01');
    expect(localDateIn(instant, 'America/Santiago')).toBe('2026-02-28');
    expect(localDateIn(instant, 'Asia/Tokyo')).toBe('2026-03-01');
    expect(localDateIn(new Date('2026-03-01T13:30:00Z'), 'Pacific/Kiritimati')).toBe('2026-03-02');
  });

  it('parses stored ISO timestamps and tolerates bad values', () => {
    expect(localDateOfIso('2026-07-10T03:00:00.000Z', 'America/Sao_Paulo')).toBe('2026-07-10');
    expect(localDateOfIso('2026-07-10T02:00:00.000Z', 'America/Sao_Paulo')).toBe('2026-07-09');
    expect(localDateOfIso(null, 'UTC')).toBeNull();
    expect(localDateOfIso('not a date', 'UTC')).toBeNull();
  });

  it('builds local wall-clock instants across DST changes', () => {
    // US spring forward 2026-03-08: 02:30 does not exist in New York → first valid minute after the gap.
    const gap = instantAtLocal('2026-03-08', 2 * 60 + 30, 'America/New_York');
    expect(localMinutesIn(gap, 'America/New_York')).toBe(3 * 60 + 30);
    // Same 09:00 local before and after the change.
    for (const d of ['2026-03-07', '2026-03-09', '2026-11-01', '2026-11-02']) {
      const at = instantAtLocal(d, 9 * 60, 'America/New_York');
      expect(localDateIn(at, 'America/New_York')).toBe(d);
      expect(localMinutesIn(at, 'America/New_York')).toBe(9 * 60);
    }
    // Southern hemisphere DST (Chile, April) and a half-hour zone.
    const cl = instantAtLocal('2026-04-05', 9 * 60, 'America/Santiago');
    expect(localMinutesIn(cl, 'America/Santiago')).toBe(9 * 60);
    const india = instantAtLocal('2026-06-01', 9 * 60, 'Asia/Kolkata');
    expect(india.toISOString()).toBe('2026-06-01T03:30:00.000Z');
  });

  it('parses clocks and buckets greetings', () => {
    expect(parseClock('09:05')).toBe(545);
    expect(() => parseClock('24:00')).toThrow();
    expect(dayPart(6 * 60)).toBe('morning');
    expect(dayPart(13 * 60)).toBe('afternoon');
    expect(dayPart(21 * 60)).toBe('evening');
    expect(dayPart(2 * 60)).toBe('evening');
  });
});
