import fc from 'fast-check';
import { DEFAULT_PROFILES, type PlantInput } from '../src';
import { santiagoWindow } from './helpers';

const indoorLight = fc.constantFrom('low', 'medium', 'bright', 'direct');
const outdoorLight = fc.constantFrom('shade', 'part_sun', 'full_sun');

export const plantArb: fc.Arbitrary<PlantInput> = fc
  .record({
    profile: fc.constantFrom(...(Object.keys(DEFAULT_PROFILES) as (keyof typeof DEFAULT_PROFILES)[])),
    potDiameterCm: fc.double({ min: 4, max: 40, noNaN: true }),
    potHeightCm: fc.double({ min: 4, max: 40, noNaN: true }),
    material: fc.constantFrom('plastic', 'terracotta', 'glazed', 'concrete'),
    substrate: fc.constantFrom('cactus_mix', 'standard_mix'),
    size: fc.constantFrom('small', 'balanced', 'large'),
    stage: fc.constantFrom('seedling', 'young', 'mature'),
    indoor: fc.boolean(),
    drainage: fc.boolean(),
    sip: fc.boolean(),
    calibration: fc.double({ min: 0.5, max: 2, noNaN: true }),
    lightIdx: fc.nat(),
  })
  .chain(({ lightIdx: _lightIdx, ...p }) =>
    (p.indoor ? indoorLight : outdoorLight).map((light) => ({ ...p, light }) as PlantInput),
  );

export const startDoyArb = fc.integer({ min: 1, max: 365 });
export const routineArb = fc.uniqueArray(fc.integer({ min: 0, max: 6 }), { minLength: 0, maxLength: 4 });
export const weekdayArb = fc.integer({ min: 0, max: 6 });
export const windowFor = (doy: number) => santiagoWindow(doy);
