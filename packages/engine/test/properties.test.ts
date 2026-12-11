import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILES, SUBSTRATE_AWC, nextWatering, potGeometry, plantSchema, substrateCapacity, updateCalibration, type PlantInput } from '../src';
import { plantArb, routineArb, startDoyArb, weekdayArb, windowFor } from './arbitraries';

const RUNS = { numRuns: 400 };
const prof = (p: PlantInput) => DEFAULT_PROFILES[p.profile as keyof typeof DEFAULT_PROFILES];

describe('engine properties (SPECS 6.11.3)', () => {
  it('interval is within [minDays, maxDays]', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, (p, doy) => {
        const r = nextWatering(p, windowFor(doy));
        expect(r.intervalDays).toBeGreaterThanOrEqual(prof(p).minDays);
        expect(r.intervalDays).toBeLessThanOrEqual(prof(p).maxDays);
      }),
      RUNS,
    );
  });

  it('more temperature / ET0 never lengthens the interval', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, fc.double({ min: 0, max: 10, noNaN: true }), (p, doy, delta) => {
        const base = windowFor(doy);
        const hot = base.map((d) => ({ ...d, tmin: d.tmin + delta, tmax: d.tmax + delta }));
        expect(nextWatering(p, hot).intervalDays).toBeLessThanOrEqual(nextWatering(p, base).intervalDays);
      }),
      RUNS,
    );
  });

  it('a taller pot never shortens the interval', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, fc.double({ min: 0, max: 20, noNaN: true }), (p, doy, extra) => {
        const days = windowFor(doy);
        const taller = { ...p, potHeightCm: Math.min((p.potHeightCm as number) + extra, 120) };
        expect(nextWatering(taller, days).intervalDays).toBeGreaterThanOrEqual(nextWatering(p, days).intervalDays);
      }),
      RUNS,
    );
  });

  it('a wider pot never lowers the dose', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, fc.double({ min: 0, max: 20, noNaN: true }), (p, doy, extra) => {
        const days = windowFor(doy);
        const wider = { ...p, potDiameterCm: Math.min((p.potDiameterCm as number) + extra, 120) };
        expect(nextWatering(wider, days).volumeMl).toBeGreaterThanOrEqual(nextWatering(p, days).volumeMl);
      }),
      RUNS,
    );
  });

  it('terracotta interval <= plastic interval', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, (p, doy) => {
        const days = windowFor(doy);
        const t = nextWatering({ ...p, material: 'terracotta' }, days).intervalDays;
        const pl = nextWatering({ ...p, material: 'plastic' }, days).intervalDays;
        expect(t).toBeLessThanOrEqual(pl);
      }),
      RUNS,
    );
  });

  it('rain changes nothing indoors', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, fc.array(fc.double({ min: 0, max: 50, noNaN: true }), { minLength: 79, maxLength: 79 }), (p, doy, rain) => {
        const indoor: PlantInput = { ...p, indoor: true, light: 'medium' };
        const dry = windowFor(doy);
        const wet = dry.map((d, i) => ({ ...d, rainMm: rain[i] as number }));
        expect(nextWatering(indoor, wet)).toEqual(nextWatering(indoor, dry));
      }),
      RUNS,
    );
  });

  it('dose <= TAW × area × 0.1 × fill (or the 5 ml floor), and no-drainage halves it', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, (p, doy) => {
        const plant = plantSchema.parse(p);
        const profile = prof(p);
        const { tawMm } = substrateCapacity(plant, profile);
        const fill = plant.sip ? 0.6 : profile.fillEff;
        const cap = tawMm * potGeometry(plant).areaCm2 * 0.1 * fill;
        const days = windowFor(doy);
        const r = nextWatering(p, days);
        expect(r.volumeMl).toBeLessThanOrEqual(Math.max(Math.round(cap), 5) + 0.5);
        const drained = nextWatering({ ...p, drainage: true }, days).volumeMl;
        const undrained = nextWatering({ ...p, drainage: false }, days).volumeMl;
        expect(undrained).toBeLessThanOrEqual(Math.max(drained / 2 + 0.5, 5));
        expect(SUBSTRATE_AWC[plant.substrate]).toBeGreaterThan(0);
      }),
      RUNS,
    );
  });

  it('calibration always stays in [0.5, 2.0]', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.5, max: 2, noNaN: true }),
        fc.double({ min: 0, max: 5, noNaN: true }),
        fc.constantFrom('wet', 'moist', 'dry', 'very_dry' as const),
        (cal, frac, obs) => {
          const c = updateCalibration(cal, frac, obs);
          expect(c).toBeGreaterThanOrEqual(0.5);
          expect(c).toBeLessThanOrEqual(2);
        },
      ),
      RUNS,
    );
  });

  it('same input => same output', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, (p, doy) => {
        expect(nextWatering(p, windowFor(doy))).toEqual(nextWatering(p, windowFor(doy)));
      }),
      RUNS,
    );
  });
});

describe('routine properties (SPECS 6.11.3, 6.13)', () => {
  it('shift within tolerance, lands on routine or is 0, stays in range, raw day independent of routine', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, routineArb, weekdayArb, (p, doy, routine, wd) => {
        const profile = prof(p);
        const days = windowFor(doy);
        const base = nextWatering(p, days);
        const r = nextWatering(p, days, { routine, lastWeekday: wd });
        expect(r.shiftDays).toBeGreaterThanOrEqual(-profile.tolEarly);
        expect(r.shiftDays).toBeLessThanOrEqual(profile.tolLate);
        if (r.shiftDays !== 0) expect(routine).toContain((wd + r.intervalDays) % 7);
        expect(r.intervalDays).toBeGreaterThanOrEqual(profile.minDays);
        expect(r.intervalDays).toBeLessThanOrEqual(profile.maxDays);
        expect(r.intervalRawDays).toBe(base.intervalRawDays);
      }),
      RUNS,
    );
  });

  it('empty routine => identical plan', () => {
    fc.assert(
      fc.property(plantArb, startDoyArb, weekdayArb, (p, doy, wd) => {
        const days = windowFor(doy);
        expect(nextWatering(p, days, { routine: [], lastWeekday: wd })).toEqual(nextWatering(p, days));
      }),
      RUNS,
    );
  });
});
