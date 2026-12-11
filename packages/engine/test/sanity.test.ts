import { describe, expect, it } from 'vitest';
import { nextWatering, updateCalibration, type PlantInput } from '../src';
import { santiagoDay, santiagoWindow } from './helpers';

const SUMMER = 15;
const WINTER = 196;
const run = (plant: PlantInput, doy: number) => nextWatering(plant, santiagoWindow(doy));

const echeveriaPlastic: PlantInput = { profile: 'succulent_rosette', potDiameterCm: 10, potHeightCm: 9, material: 'plastic', substrate: 'cactus_mix', light: 'medium' };
const echeveriaTerracotta: PlantInput = { ...echeveriaPlastic, material: 'terracotta', light: 'bright' };
const haworthia: PlantInput = { profile: 'succulent_shade', potDiameterCm: 8, potHeightCm: 7, substrate: 'cactus_mix', light: 'medium' };
const pothos: PlantInput = { profile: 'tropical_foliage', potDiameterCm: 15, potHeightCm: 14, light: 'medium' };
const fern: PlantInput = { profile: 'fern_moist', potDiameterCm: 14, potHeightCm: 13, material: 'glazed', light: 'medium' };
const cactus: PlantInput = { profile: 'cactus', potDiameterCm: 12, potHeightCm: 11, material: 'terracotta', substrate: 'cactus_mix', indoor: false, light: 'full_sun' };

describe('horticultural sanity ranges (SPECS 6.11.2)', () => {
  it('echeveria plastic indoor medium summer: 10–14 days', () => {
    expect(run(echeveriaPlastic, SUMMER).intervalDays).toBeGreaterThanOrEqual(10);
    expect(run(echeveriaPlastic, SUMMER).intervalDays).toBeLessThanOrEqual(14);
  });
  it('echeveria terracotta indoor bright summer: 6–10 days', () => {
    const d = run(echeveriaTerracotta, SUMMER).intervalDays;
    expect(d).toBeGreaterThanOrEqual(6);
    expect(d).toBeLessThanOrEqual(10);
  });
  it('echeveria indoor winter: >= 21 days', () => {
    expect(run(echeveriaPlastic, WINTER).intervalDays).toBeGreaterThanOrEqual(21);
    expect(run(echeveriaTerracotta, WINTER).intervalDays).toBeGreaterThanOrEqual(21);
  });
  it('haworthia Ø8 indoor summer: 8–14 days', () => {
    const d = run(haworthia, SUMMER).intervalDays;
    expect(d).toBeGreaterThanOrEqual(8);
    expect(d).toBeLessThanOrEqual(14);
  });
  it('pothos Ø15 indoor: summer 7–10, winter 10–14 days; dose 150–300 ml', () => {
    const s = run(pothos, SUMMER);
    expect(s.intervalDays).toBeGreaterThanOrEqual(7);
    expect(s.intervalDays).toBeLessThanOrEqual(10);
    const w = run(pothos, WINTER).intervalDays;
    expect(w).toBeGreaterThanOrEqual(10);
    expect(w).toBeLessThanOrEqual(14);
    expect(s.volumeMl).toBeGreaterThanOrEqual(150);
    expect(s.volumeMl).toBeLessThanOrEqual(300);
  });
  it('fern indoor summer: 3–5 days', () => {
    const d = run(fern, SUMMER).intervalDays;
    expect(d).toBeGreaterThanOrEqual(3);
    expect(d).toBeLessThanOrEqual(5);
  });
  it('cactus outdoor full sun summer: 7–10 days', () => {
    const d = run(cactus, SUMMER).intervalDays;
    expect(d).toBeGreaterThanOrEqual(7);
    expect(d).toBeLessThanOrEqual(10);
  });
});

describe('reference scenarios (SPECS 6.10)', () => {
  it('heat wave +8 °C shortens 13 -> 11 days', () => {
    const hot = santiagoWindow(SUMMER).map((d) => ({ ...d, tmin: d.tmin + 8, tmax: d.tmax + 8 }));
    expect(run(echeveriaPlastic, SUMMER).intervalDays).toBe(13);
    expect(nextWatering(echeveriaPlastic, hot).intervalDays).toBe(11);
  });
  it('12 mm of rain on day 3 delays an outdoor cactus 8 -> 10 days', () => {
    const wet = santiagoWindow(SUMMER).map((d, i) => ({ ...d, rainMm: i === 2 ? 12 : 0 }));
    expect(nextWatering(cactus, wet).intervalDays).toBe(10);
  });
  it('repeated "still moist" lowers calibration 1.00 -> 0.77 -> 0.60 -> 0.50 and lengthens 13 -> 17 -> 23 -> 27', () => {
    let cal = 1;
    const cals: number[] = [];
    const intervals: number[] = [];
    for (let i = 0; i < 4; i++) {
      cals.push(Math.round(cal * 100) / 100);
      intervals.push(nextWatering(echeveriaPlastic, santiagoWindow(SUMMER), { calibration: cal }).intervalDays);
      cal = updateCalibration(cal, 1, 'moist');
    }
    expect(cals).toEqual([1, 0.77, 0.6, 0.5]);
    expect(intervals).toEqual([13, 17, 23, 27]);
  });
  it('santiagoDay helper matches the fixture climate', () => {
    expect(santiagoDay(16).tmin).toBeCloseTo(13.749185115650139, 9);
  });
});
