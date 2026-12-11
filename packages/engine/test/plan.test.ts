import { describe, expect, it } from 'vitest';
import {
  EngineInputError,
  addDays,
  computePlan,
  dayOfYear,
  daysBetween,
  et0Hargreaves,
  extendWithPersistence,
  nextWatering,
  reserveLevel,
  stableDueDate,
  suggestsReview,
  updateCalibration,
  weekday,
  type DayWeatherInput,
  type PlantInput,
} from '../src';
import { santiagoWindow } from './helpers';

const echeveria: PlantInput = { profile: 'succulent_rosette', potDiameterCm: 10, potHeightCm: 9, substrate: 'cactus_mix', light: 'medium' };
const fern: PlantInput = { profile: 'fern_moist', potDiameterCm: 14, potHeightCm: 13, material: 'glazed', light: 'medium' };

/** Dated weather starting the day after `from`. */
function dated(from: string, n: number, f: (i: number) => Partial<DayWeatherInput> = () => ({})): DayWeatherInput[] {
  return santiagoWindow(15, n).map((d, i) => {
    const { doy: _doy, ...rest } = d;
    return { ...rest, date: addDays(from, i + 1), ...f(i) };
  });
}

describe('dates', () => {
  it('handles weekdays, leap years and differences', () => {
    expect(weekday('2026-12-13')).toBe(6); // Sunday
    expect(weekday('2026-12-14')).toBe(0); // Monday
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(daysBetween('2026-12-31', '2027-01-02')).toBe(2);
    expect(dayOfYear('2026-01-15')).toBe(15);
    expect(dayOfYear('2028-12-31')).toBe(366);
  });
});

describe('computePlan', () => {
  it('schedules from the last watering date', () => {
    const p = computePlan({ plant: echeveria, lastWateredOn: '2026-01-14', today: '2026-01-16', days: dated('2026-01-14', 40) });
    expect(p.status).toBe('SCHEDULED');
    expect(p.dueDate).toBe(addDays('2026-01-14', p.intervalDays));
    expect(p.reminder).toBe('WATER');
  });

  it('"I don\'t remember" => CHECK today (REQ-PLANT-03)', () => {
    const p = computePlan({ plant: echeveria, lastWateredOn: null, today: '2026-03-01', days: [], genericProfile: true });
    expect(p).toMatchObject({ status: 'OVERDUE_UNKNOWN', dueDate: '2026-03-01', reminder: 'CHECK' });
    expect(p.reasons).toEqual(['CHECK_SOIL_FIRST', 'GENERIC_PROFILE']);
    expect(p.volumeMl).toBeGreaterThanOrEqual(5);
  });

  it('last watering older than maxDays => OVERDUE_UNKNOWN', () => {
    const p = computePlan({ plant: { ...echeveria, drainage: false }, lastWateredOn: '2026-01-01', today: '2026-03-01', days: [] });
    expect(p.status).toBe('OVERDUE_UNKNOWN');
    expect(p.reasons).toContain('NO_DRAINAGE_REDUCED');
  });

  it('extends a short forecast by persistence', () => {
    const short = dated('2026-01-14', 7);
    const p = computePlan({ plant: echeveria, lastWateredOn: '2026-01-14', today: '2026-01-14', days: short });
    expect(p.intervalDays).toBeGreaterThan(7);
    expect(extendWithPersistence(short, 28)).toHaveLength(28);
    expect(extendWithPersistence(short, 3)).toHaveLength(7);
    expect(extendWithPersistence([], 3)).toEqual([]);
  });

  it('persistence also works with doy-only days', () => {
    expect(extendWithPersistence(santiagoWindow(360, 3), 10).map((d) => d.doy)).toEqual([361, 362, 363, 364, 365, 1, 2, 3, 4, 5]);
  });

  it('explains the routine shift and other reasons', () => {
    // 2026-01-11 is a Sunday; Sun+Wed routine moves echeveria 13 -> 14 days.
    const p = computePlan({
      plant: { ...echeveria, material: 'terracotta', calibration: 0.8, drainage: false },
      lastWateredOn: '2026-01-11',
      today: '2026-01-12',
      days: dated('2026-01-11', 40),
      routine: [6, 2],
      genericProfile: true,
    });
    expect(p.reasons).toEqual(expect.arrayContaining(['TERRACOTTA_DRIES_FAST', 'CALIBRATED_SLOWER', 'NO_DRAINAGE_REDUCED', 'GENERIC_PROFILE']));
    const shifted = computePlan({ plant: echeveria, lastWateredOn: '2026-01-11', today: '2026-01-12', days: dated('2026-01-11', 40), routine: [6, 2] });
    expect(shifted.shiftDays).toBe(1);
    expect(shifted.reasons).toContain('ROUTINE_SHIFT');
    expect(weekday(shifted.dueDate)).toBe(6);
  });

  it('flags CHECK, dormancy, faster calibration and minimum interval', () => {
    const winter = santiagoWindow(196, 40).map((d, i) => {
      const { doy: _doy, ...rest } = d;
      return { ...rest, date: addDays('2026-07-15', i + 1) };
    });
    const p = computePlan({ plant: echeveria, lastWateredOn: '2026-07-15', today: '2026-07-15', days: winter });
    expect(p.reasons).toEqual(expect.arrayContaining(['CHECK_SOIL_FIRST', 'DORMANT_SEASON']));
    const hot = dated('2026-01-14', 40, () => ({ et0Mm: 12 }));
    const f = computePlan({ plant: { ...fern, calibration: 2 }, lastWateredOn: '2026-01-14', today: '2026-01-14', days: hot });
    expect(f.reasons).toEqual(expect.arrayContaining(['MIN_INTERVAL', 'CALIBRATED_FASTER']));
  });

  it('flags rain delay for exposed outdoor pots only', () => {
    const cactus: PlantInput = { profile: 'cactus', potDiameterCm: 12, potHeightCm: 11, material: 'terracotta', substrate: 'cactus_mix', indoor: false, light: 'full_sun' };
    const days = dated('2026-01-14', 50, (i) => ({ rainMm: i === 2 ? 12 : 0 }));
    const exposed = computePlan({ plant: cactus, lastWateredOn: '2026-01-14', today: '2026-01-14', days });
    expect(exposed.reasons).toContain('RAIN_DELAY');
    const covered = computePlan({ plant: { ...cactus, rainExposed: false }, lastWateredOn: '2026-01-14', today: '2026-01-14', days });
    expect(covered.reasons).not.toContain('RAIN_DELAY');
    expect(covered.intervalDays).toBeLessThan(exposed.intervalDays);
  });

  it('rejects invalid input with EngineInputError', () => {
    const days = dated('2026-01-14', 30);
    expect(() => computePlan({ plant: echeveria, lastWateredOn: '2026-01-20', today: '2026-01-14', days })).toThrow(EngineInputError);
    expect(() => computePlan({ plant: echeveria, lastWateredOn: '2026-01-14', today: '2026-01-14', days: [] })).toThrow(EngineInputError);
    expect(() => computePlan({ plant: { ...echeveria, light: 'full_sun' }, lastWateredOn: null, today: '2026-01-14', days })).toThrow(/light/);
    expect(() => computePlan({ plant: { ...echeveria, profile: 'nope' }, lastWateredOn: null, today: '2026-01-14', days })).toThrow(EngineInputError);
    expect(() => computePlan({ plant: echeveria, lastWateredOn: '14/01/2026', today: '2026-01-14', days })).toThrow(EngineInputError);
    expect(() => nextWatering(echeveria, santiagoWindow(15, 5))).toThrow(/Not enough/);
    expect(() => nextWatering(echeveria, [{ tmin: 30, tmax: 10, lat: 0, doy: 1 }])).toThrow(EngineInputError);
    expect(() => nextWatering(echeveria, [{ tmin: 10, tmax: 20, lat: 0 }])).toThrow(/date or doy/);
    expect(() => nextWatering(echeveria, santiagoWindow(15), { lastWeekday: 9, routine: [1] })).toThrow(EngineInputError);
    expect(() => nextWatering(echeveria, santiagoWindow(15), { calibration: 3 })).toThrow(EngineInputError);
    expect(() => updateCalibration(1, 1, 'soggy' as 'wet')).toThrow(EngineInputError);
  });

  it('computes 100 plants well under 200 ms (REQ-NFR-02)', () => {
    const days = dated('2026-01-14', 16);
    const t0 = performance.now();
    for (let i = 0; i < 100; i++) computePlan({ plant: { ...echeveria, potDiameterCm: 6 + (i % 20) }, lastWateredOn: '2026-01-14', today: '2026-01-15', days });
    expect(performance.now() - t0).toBeLessThan(200);
  });
});

describe('helpers', () => {
  it('ET0 is never negative', () => {
    expect(et0Hargreaves(-10, -12, 60, 1)).toBe(0);
  });
  it('plan hysteresis keeps the previous date when close and far from notifying', () => {
    expect(stableDueDate(null, '2026-01-10', 48)).toBe('2026-01-10');
    expect(stableDueDate('2026-01-10', '2026-01-11', 48)).toBe('2026-01-10');
    expect(stableDueDate('2026-01-10', '2026-01-11', 12)).toBe('2026-01-11');
    expect(stableDueDate('2026-01-10', '2026-01-13', 48)).toBe('2026-01-13');
  });
  it('reserve words', () => {
    expect([reserveLevel(0.9), reserveLevel(0.5), reserveLevel(0.1)]).toEqual(['high', 'medium', 'low']);
  });
  it('suggests reviewing the setup after 4 feedbacks in the same direction', () => {
    expect(suggestsReview(['moist', 'wet', 'moist'])).toBeNull();
    expect(suggestsReview(['moist', 'wet', 'moist', 'moist'])).toBe('SLOWER');
    expect(suggestsReview(['very_dry', 'very_dry', 'very_dry', 'very_dry'])).toBe('FASTER');
    expect(suggestsReview(['dry', 'moist', 'moist', 'moist'])).toBeNull();
  });
});
