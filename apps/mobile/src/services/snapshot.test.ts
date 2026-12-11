import { addDays } from '@sedum/engine';
import { createPlant } from '@/data/plantsRepo';
import { saveHome } from '@/data/locationRepo';
import { saveSetting } from '@/data/settingsRepo';
import { createSpace } from '@/data/spacesRepo';
import { recordWatering } from '@/data/eventsRepo';
import { quickAddRecord } from '@/features/plants/domain/plant';
import { testDb } from '@/test-utils/db';
import { buildSnapshot, isGeneric, PlanCache, weatherFor } from './snapshot';

const device = { timeZone: 'America/Santiago', regionCode: 'CL' };

function plant(id: string, over: Partial<Parameters<typeof quickAddRecord>[0]> = {}) {
  return quickAddRecord({
    id,
    speciesId: null,
    profileId: 'succulent_rosette',
    name: id,
    pot: 'M',
    spaceId: null,
    locationId: null,
    lastWateredAt: '2026-11-20T15:00:00.000Z',
    createdAt: '2026-11-01T00:00:00.000Z',
    ...over,
  });
}

describe('app snapshot', () => {
  it('works offline from the database alone: home default, plans, round', async () => {
    const db = await testDb();
    createSpace(db, 'living', 'Sala');
    createPlant(db, plant('a', { spaceId: 'living' }), 'e1');
    createPlant(db, plant('b', { lastWateredAt: null }), 'e2');
    const s = buildSnapshot(db, new Date('2026-12-05T13:00:00Z'), device, new PlanCache());
    expect(s.hasHome).toBe(false);
    expect(s.home).toMatchObject({ zone: 'temperate', hemisphere: 'S', timeZone: 'America/Santiago' });
    expect(s.today).toBe('2026-12-05');
    expect(s.plans.size).toBe(2);
    // "No recuerdo" → CHECK today, so it is always in today's round.
    expect(s.plans.get('b')?.reminder).toBe('CHECK');
    expect(s.round.groups.flatMap((g) => g.items).some((i) => i.plantId === 'b')).toBe(true);
    expect(isGeneric(s.plants[0] as never)).toBe(true);
  });

  it('routine and climate settings change the plan; the cache reuses unchanged plans', async () => {
    const db = await testDb();
    saveHome(db, { zone: 'arid', hemisphere: 'N', timeZone: 'America/Phoenix', lat: null });
    createPlant(db, plant('a', { lastWateredAt: '2026-12-01T19:00:00.000Z' }), 'e1');
    const cache = new PlanCache();
    const now = new Date('2026-12-03T19:00:00Z');
    const first = buildSnapshot(db, now, device, cache);
    const again = buildSnapshot(db, now, device, cache);
    expect(again.plans.get('a')).toBe(first.plans.get('a'));

    saveSetting(db, 'routineWeekdays', [5]);
    const withRoutine = buildSnapshot(db, now, device, cache);
    expect(withRoutine.ctx.routine).toEqual([5]);
    expect(withRoutine.plans.get('a')).not.toBe(first.plans.get('a'));
  });

  it('a watering moves the plant out of today and into the coming days', async () => {
    const db = await testDb();
    createPlant(db, plant('a', { lastWateredAt: null }), 'e1');
    const now = new Date('2026-12-05T13:00:00Z');
    expect(buildSnapshot(db, now, device, new PlanCache()).round.summary.plants).toBe(1);
    recordWatering(db, [{ eventId: 'w1', plantId: 'a', volumeMl: 50 }], now.toISOString(), 'user');
    const after = buildSnapshot(db, now, device, new PlanCache());
    expect(after.round.summary.plants).toBe(0);
    expect((after.plans.get('a')?.dueDate ?? '') > after.today).toBe(true);
  });

  it('climatology weather feeds the right hemisphere', () => {
    const south = weatherFor({ zone: 'mediterranean', hemisphere: 'S', timeZone: 'UTC', lat: null })('2027-01-15', 1)[0];
    const north = weatherFor({ zone: 'mediterranean', hemisphere: 'N', timeZone: 'UTC', lat: 40.4 })('2027-01-15', 1)[0];
    expect(south?.tmax).toBeGreaterThan(north?.tmax as number);
    expect(north?.lat).toBe(40.4);
    expect(addDays('2027-01-15', 1)).toBe('2027-01-16');
  });
});
