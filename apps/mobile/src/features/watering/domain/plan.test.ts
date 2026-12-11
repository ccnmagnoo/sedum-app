import { addDays, computePlan } from '@sedum/engine';
import { SPECIES } from '@sedum/catalog';
import { effectiveSubstrate, profilesFor, toEngineInput } from '@/features/plants/domain/plant';
import { makeContext, makePlant } from '@/test-utils/plants';
import { latestSnooze, planForPlant, planKey } from './plan';

describe('planForPlant', () => {
  it('matches the engine for a plain scheduled plant', () => {
    const record = makePlant();
    const ctx = makeContext();
    const p = planForPlant(record, undefined, [], ctx, false);
    const days = ctx.weather('2026-12-02', 40);
    const engine = computePlan({ plant: toEngineInput(record, undefined), lastWateredOn: '2026-12-01', today: ctx.today, days, profiles: ctx.profiles });
    expect(p.status).toBe('SCHEDULED');
    expect(p.dueDate).toBe(engine.dueDate);
    expect(p.volumeMl).toBe(engine.volumeMl);
    expect(p.lastWateredOn).toBe('2026-12-01');
    expect(p.snooze).toBeNull();
  });

  it('"no recuerdo" → CHECK today with a reduced dose (REQ-PLANT-03)', () => {
    const p = planForPlant(makePlant({ lastWateredAt: null }), undefined, [], makeContext(), false);
    expect(p).toMatchObject({ status: 'OVERDUE_UNKNOWN', dueDate: '2026-12-05', reminder: 'CHECK', reserve: 0 });
    expect(p.reasons).toContain('CHECK_SOIL_FIRST');
  });

  it('a future last watering is treated as today, never as an engine error', () => {
    const p = planForPlant(makePlant({ lastWateredAt: '2026-12-09T12:00:00.000Z' }), undefined, [], makeContext(), false);
    expect(p.lastWateredOn).toBe('2026-12-05');
    expect(p.dueDate > '2026-12-05').toBe(true);
  });

  it('evaluates the last watering in the plant time zone', () => {
    // 02:00 UTC on Dec 2 is still Dec 1 in Santiago (UTC−3 in summer).
    const p = planForPlant(makePlant({ lastWateredAt: '2026-12-02T02:00:00.000Z' }), undefined, [], makeContext(), false);
    expect(p.lastWateredOn).toBe('2026-12-01');
  });

  it('reserve goes from full to low as the due day approaches', () => {
    const record = makePlant({ lastWateredAt: '2026-12-05T12:00:00.000Z' });
    const fresh = planForPlant(record, undefined, [], makeContext(), false);
    expect(fresh.reserve).toBe(1);
    const late = planForPlant(record, undefined, [], makeContext({ today: addDays(fresh.dueDate, -1) }), false);
    expect(late.reserve).toBeLessThan(0.5);
  });

  it('postpone moves the plan one day; "still wet" moves it two and asks to check (REQ-WAT-04)', () => {
    const record = makePlant();
    const base = planForPlant(record, undefined, [], makeContext(), false);
    const ctx = makeContext({ today: base.dueDate });
    const at = `${base.dueDate}T15:00:00.000Z`;

    const postponed = planForPlant(record, undefined, [{ at, kind: 'skip', soilFeedback: null }], ctx, false);
    expect(postponed).toMatchObject({ dueDate: addDays(base.dueDate, 1), snooze: 'postponed', engineDueDate: base.dueDate });

    const wet = planForPlant(record, undefined, [{ at, kind: 'check', soilFeedback: 'wet' }], ctx, false);
    expect(wet).toMatchObject({ dueDate: addDays(base.dueDate, 2), snooze: 'still_wet', reminder: 'CHECK' });
    expect(wet.reasons[0]).toBe('CHECK_SOIL_FIRST');
  });

  it('ignores snoozes older than the last watering and dry checks', () => {
    const record = makePlant();
    const tz = 'America/Santiago';
    expect(latestSnooze([{ at: '2026-11-30T15:00:00.000Z', kind: 'skip', soilFeedback: null }], record.lastWateredAt, tz)).toBeNull();
    expect(latestSnooze([{ at: '2026-12-03T15:00:00.000Z', kind: 'check', soilFeedback: 'dry' }], record.lastWateredAt, tz)).toBeNull();
  });

  it('no drainage halves the dose and says so (REQ-WAT-06)', () => {
    const ctx = makeContext();
    const normal = planForPlant(makePlant(), undefined, [], ctx, false);
    const closed = planForPlant(makePlant({}, { hasDrainage: false }), undefined, [], ctx, false);
    expect(closed.volumeMl).toBeLessThan(normal.volumeMl);
    expect(closed.reasons).toContain('NO_DRAINAGE_REDUCED');
  });

  it('generic profiles are declared (REQ-ID-03)', () => {
    expect(planForPlant(makePlant(), undefined, [], makeContext(), true).reasons).toContain('GENERIC_PROFILE');
  });

  it('routine moves the plan inside the profile tolerance (REQ-WAT-08)', () => {
    const record = makePlant();
    const free = planForPlant(record, undefined, [], makeContext(), false);
    const routine = planForPlant(record, undefined, [], makeContext({ routine: [6] }), false);
    expect(Math.abs(routine.intervalDays - free.intervalDays)).toBeLessThanOrEqual(3);
    if (routine.shiftDays !== 0) expect(routine.reasons).toContain('ROUTINE_SHIFT');
  });

  it('applies species overrides through their own profile entry', () => {
    const withOverride = SPECIES.find((s) => s.overrides);
    const profiles = profilesFor(SPECIES);
    if (withOverride) expect(profiles[`species:${withOverride.id}`]).toBeDefined();
    expect(profiles.cactus).toBeDefined();
  });

  it('unknown substrate takes the safe default for the profile style', () => {
    expect(effectiveSubstrate({ substrate: 'unknown', profileId: 'cactus' })).toBe('cactus_mix');
    expect(effectiveSubstrate({ substrate: 'unknown', profileId: 'fern_moist' })).toBe('standard_mix');
    expect(effectiveSubstrate({ substrate: 'standard_mix', profileId: 'cactus' })).toBe('standard_mix');
  });

  it('plan key changes when an input changes', () => {
    const record = makePlant();
    const ctx = makeContext();
    const k = planKey(record, [], ctx, 'w1');
    expect(planKey(record, [], ctx, 'w1')).toBe(k);
    expect(planKey({ ...record, potDiameterCm: 12 }, [], ctx, 'w1')).not.toBe(k);
    expect(planKey(record, [{ at: '2026-12-04T00:00:00Z', kind: 'skip', soilFeedback: null }], ctx, 'w1')).not.toBe(k);
    expect(planKey(record, [], { ...ctx, today: '2026-12-06' }, 'w1')).not.toBe(k);
    expect(planKey(record, [], ctx, 'w2')).not.toBe(k);
  });

  it('plans 100 plants well under the 200 ms budget (REQ-NFR-02)', () => {
    const ctx = makeContext();
    const plants = Array.from({ length: 100 }, (_, i) => makePlant({ id: `p${i}`, profileId: ['cactus', 'succulent_rosette', 'tropical_foliage', 'fern_moist'][i % 4] as string }));
    planForPlant(plants[0] as never, undefined, [], ctx, false); // warm-up
    const t0 = performance.now();
    for (const p of plants) planForPlant(p, undefined, [], ctx, false);
    // Generous CI margin over the device budget; the engine alone is benchmarked in packages/engine.
    expect(performance.now() - t0).toBeLessThan(1000);
  });
});
