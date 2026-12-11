import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_UNITS, EngineInputError, calibratedUnits, friendlyMeasure } from '../src';

const perUnit = Object.fromEntries(DEFAULT_UNITS.map((u) => [u.key, u.ml]));

describe('friendly measures (SPECS 6.11.4)', () => {
  it('never exceeds 12 % error (on the exact measure volume) and never thirds/quarters of a spoon', () => {
    fc.assert(
      fc.property(fc.double({ min: 1, max: 1000, noNaN: true }), (ml) => {
        const m = friendlyMeasure(ml);
        if (m === null) return;
        const exact = (m.whole + m.fraction) * (perUnit[m.unit] as number);
        expect(Math.abs(exact - ml) / ml).toBeLessThanOrEqual(0.12 + 1e-9);
        if (m.unit === 'teaspoon' || m.unit === 'tablespoon') expect([0, 0.5]).toContain(m.fraction);
      }),
      { numRuns: 2000 },
    );
  });

  it('a valid measure exists for every volume between 5 and 600 ml', () => {
    for (let ml = 5; ml <= 600; ml++) expect(friendlyMeasure(ml), `${ml} ml`).not.toBeNull();
  });

  it('sprays only at <= 12 ml by default', () => {
    expect(friendlyMeasure(3)?.unit).toBe('spray_push');
    expect(friendlyMeasure(31)?.unit).not.toBe('spray_push');
    expect(friendlyMeasure(20, true)?.unit).not.toBe('spray_push');
  });

  it('uses calibrated units', () => {
    const units = calibratedUnits({ glass: 250 });
    expect(friendlyMeasure(250, false, units)).toMatchObject({ unit: 'glass', count: 1, shownMl: 250 });
    expect(() => calibratedUnits({ cup: 0 })).toThrow(EngineInputError);
  });

  it('returns null when nothing fits and rejects invalid volumes', () => {
    expect(friendlyMeasure(5000)).toBeNull();
    expect(() => friendlyMeasure(0)).toThrow(EngineInputError);
    expect(() => friendlyMeasure(Number.NaN)).toThrow(EngineInputError);
  });
});
