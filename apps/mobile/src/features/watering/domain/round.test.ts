import { makeContext, makePlant } from '@/test-utils/plants';
import { planForPlant, type PlantPlan } from './plan';
import { groupByDay, projectPlant } from './projection';
import { todayRound } from './round';

function fakePlan(plantId: string, dueDate: string, volumeMl = 100): PlantPlan {
  const p = planForPlant(makePlant({ id: plantId }), undefined, [], makeContext(), false);
  return { ...p, plantId, dueDate, volumeMl };
}

describe('todayRound (REQ-WAT-09)', () => {
  const today = '2026-12-05';
  const spaces = [
    { id: 'balcony', sort: 1 },
    { id: 'living', sort: 0 },
  ];
  const plants = [
    { id: 'a', spaceId: 'balcony', name: 'Cactus' },
    { id: 'b', spaceId: 'living', name: 'Pothos' },
    { id: 'c', spaceId: 'living', name: 'Echeveria' },
    { id: 'd', spaceId: null, name: 'Aloe' },
    { id: 'e', spaceId: 'deleted-space', name: 'Jade' },
    { id: 'f', spaceId: 'living', name: 'Fern' },
    { id: 'g', spaceId: 'living', name: 'Later' },
  ];
  const plans = new Map<string, PlantPlan>([
    ['a', fakePlan('a', today, 150)],
    ['b', fakePlan('b', '2026-12-03', 120)],
    ['c', fakePlan('c', today, 120)],
    ['d', fakePlan('d', today, 0)],
    ['e', fakePlan('e', today, 10)],
    ['f', fakePlan('f', '2026-12-06')],
    ['g', fakePlan('g', '2026-12-08')],
  ]);

  it('groups due plants by space in the user order, without-space last', () => {
    const r = todayRound(plants, plans, spaces, today);
    expect(r.groups.map((g) => g.spaceId)).toEqual(['living', 'balcony', null]);
    expect(r.groups[0]?.items.map((i) => i.plantId)).toEqual(['c', 'b']);
    expect(r.groups[2]?.items.map((i) => i.plantId)).toEqual(['d', 'e']);
  });

  it('marks earlier days as waiting (no guilt wording, but kept in the round)', () => {
    const r = todayRound(plants, plans, spaces, today);
    const b = r.groups[0]?.items.find((i) => i.plantId === 'b');
    expect(b?.waiting).toBe(true);
  });

  it('summarises N plants · ml · minutes and the next 3 days', () => {
    const r = todayRound(plants, plans, spaces, today);
    expect(r.summary).toEqual({ plants: 5, totalMl: 400, minutes: 4 });
    expect(r.upcoming).toEqual([
      { date: '2026-12-06', plants: 1 },
      { date: '2026-12-08', plants: 1 },
    ]);
  });

  it('empty round when nothing is due', () => {
    const r = todayRound([], new Map(), [], today);
    expect(r).toEqual({ summary: { plants: 0, totalMl: 0, minutes: 0 }, groups: [], upcoming: [] });
  });
});

describe('calendar projection (REQ-WAT-05)', () => {
  it('chains plans over 30 days, never in the past', () => {
    const ctx = makeContext();
    const record = makePlant({ profileId: 'fern_moist' });
    const first = planForPlant(record, undefined, [], ctx, false);
    const items = projectPlant(record, undefined, first, ctx, false);
    expect(items.length).toBeGreaterThan(3);
    expect((items[0]?.date ?? '') >= ctx.today).toBe(true);
    for (let i = 1; i < items.length; i++) expect((items[i] as { date: string }).date > (items[i - 1] as { date: string }).date).toBe(true);
    expect((items[items.length - 1] as { date: string }).date <= '2027-01-03').toBe(true);
  });

  it('a slow cactus has few waterings in 30 days', () => {
    const ctx = makeContext();
    const record = makePlant({ profileId: 'cactus', pot: 'L' });
    const items = projectPlant(record, undefined, planForPlant(record, undefined, [], ctx, false), ctx, false);
    expect(items.length).toBeLessThanOrEqual(4);
  });

  it('groups by day with totals', () => {
    const g = groupByDay([
      { plantId: 'a', date: '2026-12-07', reminder: 'WATER', volumeMl: 100 },
      { plantId: 'b', date: '2026-12-06', reminder: 'WATER', volumeMl: 50 },
      { plantId: 'c', date: '2026-12-07', reminder: 'CHECK', volumeMl: 30 },
    ]);
    expect([...g.keys()]).toEqual(['2026-12-06', '2026-12-07']);
    expect(g.get('2026-12-07')?.totalMl).toBe(130);
  });
});
