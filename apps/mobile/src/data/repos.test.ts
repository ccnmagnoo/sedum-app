import { makeContext, makePlant } from '@/test-utils/plants';
import { seqId, testDb } from '@/test-utils/db';
import type { Db } from './db';
import { correctToStillWet, eventsFor, history, recordSnooze, recordWatering } from './eventsRepo';
import { defaultHome, guessHemisphere, loadHome, saveHome } from './locationRepo';
import { savePlans, previousDueDates } from './plansRepo';
import { addPhoto, archivePlant, coverPhotos, createPlant, getPlant, listActivePlants, updatePlant } from './plantsRepo';
import { loadSettings, saveSetting } from './settingsRepo';
import { createSpace, deleteSpace, listSpaces, renameSpace, reorderSpaces, setSpaceIcon } from './spacesRepo';
import { planForPlant } from '@/features/watering/domain/plan';

let db: Db;
beforeEach(async () => {
  db = await testDb();
});

describe('settings repo', () => {
  it('saves and loads typed settings, overwriting', () => {
    saveSetting(db, 'routineWeekdays', [6, 2]);
    saveSetting(db, 'routineWeekdays', [3]);
    saveSetting(db, 'onboardingDone', true);
    expect(loadSettings(db)).toMatchObject({ routineWeekdays: [3], onboardingDone: true, reminderTime: '09:00' });
  });
});

describe('location repo', () => {
  it('stores home with latitude rounded to 0.1°', () => {
    expect(loadHome(db)).toBeNull();
    saveHome(db, { zone: 'mediterranean', hemisphere: 'S', timeZone: 'America/Santiago', lat: -33.4567 });
    expect(loadHome(db)).toEqual({ zone: 'mediterranean', hemisphere: 'S', timeZone: 'America/Santiago', lat: -33.5 });
    saveHome(db, { zone: 'arid', hemisphere: 'N', timeZone: 'America/Phoenix', lat: null });
    expect(loadHome(db)?.zone).toBe('arid');
  });
  it('guesses the hemisphere from the region', () => {
    expect(guessHemisphere('cl')).toBe('S');
    expect(guessHemisphere('MX')).toBe('N');
    expect(defaultHome('UTC', null)).toMatchObject({ zone: 'temperate', hemisphere: 'N' });
  });
});

describe('spaces repo', () => {
  it('creates in order, renames, reorders, and deleting only unassigns plants', () => {
    createSpace(db, 's1', ' Sala ');
    createSpace(db, 's2', 'Balcón');
    expect(listSpaces(db).map((s) => s.name)).toEqual(['Sala', 'Balcón']);
    renameSpace(db, 's2', 'Terraza');
    reorderSpaces(db, ['s2', 's1']);
    expect(listSpaces(db).map((s) => s.name)).toEqual(['Terraza', 'Sala']);
    createPlant(db, makePlant({ id: 'p1', spaceId: 's1' }), seqId());
    deleteSpace(db, 's1');
    expect(listSpaces(db)).toHaveLength(1);
    expect(getPlant(db, 'p1')?.spaceId).toBeNull();
  });

  it('stores the chosen icon and lets it change', () => {
    createSpace(db, 's3', 'Baño', 'bathroom');
    expect(listSpaces(db).find((s) => s.id === 's3')?.icon).toBe('bathroom');
    setSpaceIcon(db, 's3', 'window');
    expect(listSpaces(db).find((s) => s.id === 's3')?.icon).toBe('window');
  });
});

describe('plants and events repos', () => {
  it('records the initial watering as an event; "no recuerdo" records none', () => {
    createPlant(db, makePlant({ id: 'p1' }), 'e1');
    createPlant(db, makePlant({ id: 'p2', lastWateredAt: null }), 'e2');
    expect(history(db, 'p1')).toHaveLength(1);
    expect(history(db, 'p2')).toHaveLength(0);
  });

  it('"Regar todas" waters many plants at once and moves last watering forward', () => {
    createPlant(db, makePlant({ id: 'p1' }), seqId());
    createPlant(db, makePlant({ id: 'p2', lastWateredAt: null }), seqId());
    const at = '2026-12-08T12:00:00.000Z';
    recordWatering(db, [
      { eventId: 'w1', plantId: 'p1', volumeMl: 80 },
      { eventId: 'w2', plantId: 'p2', volumeMl: 50, amount: 'little' },
    ], at, 'user');
    expect(getPlant(db, 'p1')?.lastWateredAt).toBe(at);
    expect(getPlant(db, 'p2')?.lastWateredAt).toBe(at);
  });

  it('a watering registered for an earlier date does not move last watering back (REQ-WAT-02)', () => {
    createPlant(db, makePlant({ id: 'p1' }), seqId());
    recordWatering(db, [{ eventId: 'w1', plantId: 'p1', volumeMl: 80 }], '2026-11-20T12:00:00.000Z', 'user');
    expect(getPlant(db, 'p1')?.lastWateredAt).toBe('2026-12-01T13:00:00.000Z');
  });

  it('"still moist" correction replaces only the watering just made', () => {
    createPlant(db, makePlant({ id: 'p1' }), seqId());
    recordWatering(db, [{ eventId: 'w1', plantId: 'p1', volumeMl: 80 }], '2026-12-08T12:00:00.000Z', 'user');
    correctToStillWet(db, 'w1', 'c1', '2026-12-08T12:01:00.000Z');
    expect(getPlant(db, 'p1')?.lastWateredAt).toBe('2026-12-01T13:00:00.000Z');
    const events = eventsFor(db, ['p1']).get('p1') ?? [];
    expect(events.map((e) => e.kind).sort()).toEqual(['check', 'water']);
    // The plan now asks to check two days later.
    const plan = planForPlant(getPlant(db, 'p1') as never, undefined, events, makeContext({ today: '2026-12-08' }), false);
    expect(plan.snooze).toBe('still_wet');
  });

  it('snoozes are stored as skip / wet check', () => {
    createPlant(db, makePlant({ id: 'p1' }), seqId());
    recordSnooze(db, 's1', 'p1', 'postpone', '2026-12-05T12:00:00.000Z', 'notification');
    recordSnooze(db, 's2', 'p1', 'still_wet', '2026-12-06T12:00:00.000Z', 'user');
    const kinds = (eventsFor(db, ['p1']).get('p1') ?? []).map((e) => `${e.kind}:${e.soilFeedback}`).sort();
    expect(kinds).toEqual(['check:wet', 'skip:null', 'water:null']);
  });

  it('edits recalculable fields and archives without deleting history', () => {
    createPlant(db, makePlant({ id: 'p1' }), seqId());
    updatePlant(db, 'p1', { potDiameterCm: 15, hasDrainage: false, name: 'Rosa de piedra' });
    expect(getPlant(db, 'p1')).toMatchObject({ potDiameterCm: 15, hasDrainage: false, name: 'Rosa de piedra' });
    expect(() => updatePlant(db, 'p1', { potDiameterCm: 500 })).toThrow();
    archivePlant(db, 'p1', '2026-12-10T00:00:00.000Z');
    expect(listActivePlants(db)).toHaveLength(0);
    expect(history(db, 'p1')).toHaveLength(1);
  });

  it('cover photo is the newest photo', () => {
    createPlant(db, makePlant({ id: 'p1' }), seqId());
    addPhoto(db, { id: 'f1', plantId: 'p1', takenAt: '2026-12-01T00:00:00Z', path: 'a.jpg', width: 10, height: 10 });
    addPhoto(db, { id: 'f2', plantId: 'p1', takenAt: '2026-12-03T00:00:00Z', path: 'b.jpg', width: 10, height: 10 });
    expect(coverPhotos(db).get('p1')).toBe('b.jpg');
  });
});

describe('plans repo', () => {
  it('upserts plans and returns previous due dates', () => {
    createPlant(db, makePlant({ id: 'p1' }), seqId());
    const plan = planForPlant(makePlant({ id: 'p1' }), undefined, [], makeContext(), false);
    savePlans(db, [plan], '2026-12-05T00:00:00Z', 'k');
    savePlans(db, [{ ...plan, dueDate: '2026-12-20' }], '2026-12-06T00:00:00Z', 'k');
    expect(previousDueDates(db).get('p1')).toBe('2026-12-20');
  });
});
