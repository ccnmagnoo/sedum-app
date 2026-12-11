import { computePlan } from '@sedum/engine';
import { describe, expect, it } from 'vitest';
import { CLIMATE, CLIMATE_ZONES, climateFileSchema, climatologyDays, GROWTH_FORMS, PROFILES, profileStyle } from '../src';
import climateJson from '../climate-zones.json';

describe('climate zones (SPECS 6.3)', () => {
  it('cover the five zones, all drafts with a source', () => {
    expect(Object.keys(CLIMATE).sort()).toEqual([...CLIMATE_ZONES].sort());
    for (const z of Object.values(CLIMATE)) {
      expect(z.review_status).toBe('draft');
      expect(z.source.length).toBeGreaterThan(10);
    }
  });

  it('rejects tmin above tmax and missing months', () => {
    const bad = structuredClone(climateJson) as Record<string, { tmin_c: number[]; rain_mm: number[] }>;
    (bad.arid as { tmin_c: number[] }).tmin_c[0] = 60;
    expect(climateFileSchema.safeParse(bad).success).toBe(false);
    const short = structuredClone(climateJson) as Record<string, { rain_mm: number[] }>;
    (short.cold as { rain_mm: number[] }).rain_mm.pop();
    expect(climateFileSchema.safeParse(short).success).toBe(false);
  });
});

describe('climatologyDays', () => {
  it('returns n consecutive days with tmin <= tmax', () => {
    const days = climatologyDays({ zone: 'temperate', hemisphere: 'S', fromDate: '2026-12-30', n: 5 });
    expect(days.map((d) => d.date)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    for (const d of days) expect(d.tmin).toBeLessThanOrEqual(d.tmax);
  });

  it('inverts seasons for the other hemisphere', () => {
    const southJan = climatologyDays({ zone: 'mediterranean', hemisphere: 'S', fromDate: '2027-01-15', n: 1 })[0];
    const northJan = climatologyDays({ zone: 'mediterranean', hemisphere: 'N', fromDate: '2027-01-15', n: 1 })[0];
    const northJul = climatologyDays({ zone: 'mediterranean', hemisphere: 'N', fromDate: '2027-07-15', n: 1 })[0];
    expect(southJan?.tmax).toBeGreaterThan(28); // Santiago summer
    expect(northJan?.tmax).toBeLessThan(18); // same station, winter for the north
    expect(northJul?.tmax).toBeCloseTo(southJan?.tmax as number, 0);
    expect(northJan?.lat).toBeGreaterThan(0);
    expect(southJan?.lat).toBeLessThan(0);
  });

  it('is continuous across month boundaries (no jump on the 1st)', () => {
    for (const zone of CLIMATE_ZONES) {
      const days = climatologyDays({ zone, hemisphere: 'N', fromDate: '2027-01-01', n: 365 });
      for (let i = 1; i < days.length; i++) {
        const a = days[i - 1] as { tmax: number };
        const b = days[i] as { tmax: number };
        expect(Math.abs(b.tmax - a.tmax)).toBeLessThan(0.6);
      }
    }
  });

  it('spreads monthly rain evenly', () => {
    const june = climatologyDays({ zone: 'mediterranean', hemisphere: 'S', fromDate: '2027-06-01', n: 30 });
    const total = june.reduce((s, d) => s + (d.rainMm ?? 0), 0);
    expect(total).toBeCloseTo(CLIMATE.mediterranean.rain_mm[5] as number, 0);
  });

  it('uses the user latitude when given', () => {
    expect(climatologyDays({ zone: 'tropical', hemisphere: 'S', lat: -12.1, fromDate: '2027-01-01', n: 1 })[0]?.lat).toBe(-12.1);
  });

  it('feeds the engine for every zone and hemisphere', () => {
    for (const zone of CLIMATE_ZONES) {
      for (const hemisphere of ['N', 'S'] as const) {
        const days = climatologyDays({ zone, hemisphere, fromDate: '2027-01-02', n: 50 });
        const plan = computePlan({
          plant: { profile: 'succulent_rosette', potDiameterCm: 10, potHeightCm: 9, substrate: 'cactus_mix' },
          lastWateredOn: '2027-01-01',
          today: '2027-01-03',
          days,
          profiles: PROFILES,
        });
        expect(plan.intervalDays).toBeGreaterThanOrEqual(5);
        expect(plan.volumeMl).toBeGreaterThan(0);
      }
    }
  });
});

describe('profile styles and growth forms', () => {
  it('every growth form is a profile with a style', () => {
    for (const g of GROWTH_FORMS) {
      expect(PROFILES[g]).toBeDefined();
      expect(profileStyle(g)).toBeDefined();
    }
    expect(profileStyle('cactus')).toBe('soak_and_drain');
    expect(profileStyle('nope')).toBeUndefined();
  });
});
