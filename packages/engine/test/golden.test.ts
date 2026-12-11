import { describe, expect, it } from 'vitest';
import { friendlyMeasure, nextWatering, reserveFraction, roundSummary, updateCalibration } from '../src';
import { fixtures, toDays, toPlant, type GoldenDay, type GoldenPlant } from './helpers';

type Expected = {
  interval_days: number;
  interval_raw_days: number;
  shift_days: number;
  depletion_mm: number;
  raw_mm: number;
  volume_ml: number;
  reminder: string;
};

function expectMatches(r: ReturnType<typeof nextWatering>, e: Expected) {
  expect(r.intervalDays).toBe(e.interval_days);
  expect(r.intervalRawDays).toBe(e.interval_raw_days);
  expect(r.shiftDays).toBe(e.shift_days);
  expect(Math.abs(r.depletionMm - e.depletion_mm)).toBeLessThanOrEqual(0.01);
  expect(Math.abs(r.rawMm - e.raw_mm)).toBeLessThanOrEqual(0.01);
  expect(Math.abs(r.volumeMl - e.volume_ml)).toBeLessThanOrEqual(1);
  expect(r.reminder).toBe(e.reminder);
}

describe('golden cases (SPECS 6.10)', () => {
  it.each(fixtures.cases.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    const r = nextWatering(toPlant(c.plant as GoldenPlant), toDays(c.days as GoldenDay[]), { calibration: c.cal });
    expectMatches(r, c.expected as Expected);
  });

  it.each(fixtures.routine.map((c) => [c.name, c] as const))('routine %s', (_name, c) => {
    const r = nextWatering(toPlant(c.plant as GoldenPlant), toDays(c.days as GoldenDay[]), {
      routine: c.routine,
      lastWeekday: c.last_weekday,
    });
    expectMatches(r, c.expected as Expected);
  });

  it.each(fixtures.friendly.map((c) => [c.ml, c] as const))('friendly %d ml', (_ml, c) => {
    const m = friendlyMeasure(c.ml, c.allow_spray);
    if (c.expected === null) {
      expect(m).toBeNull();
      return;
    }
    const [unit, count, shown] = c.expected as [string, number, number];
    expect(m).toMatchObject({ unit, count, shownMl: shown });
  });

  it.each(fixtures.calibration.map((c) => [`${c.cal}/${c.model_fraction}/${c.observed}`, c] as const))('calibration %s', (_k, c) => {
    const r = updateCalibration(c.cal, c.model_fraction, c.observed as 'wet' | 'moist' | 'dry' | 'very_dry');
    expect(r).toBeCloseTo(c.expected, 4);
  });

  it.each(fixtures.reserve.map((c) => [c.dep_mm, c] as const))('reserve dep=%d', (_d, c) => {
    expect(reserveFraction(c.dep_mm, c.raw_mm)).toBeCloseTo(c.expected, 2);
  });

  it.each(fixtures.round.map((c, i) => [i, c] as const))('round #%d', (_i, c) => {
    const e = c.expected as { plants: number; total_ml: number; minutes: number };
    expect(roundSummary(c.volumes)).toEqual({ plants: e.plants, totalMl: e.total_ml, minutes: e.minutes });
  });
});
