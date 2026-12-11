import { and, desc, eq, inArray } from 'drizzle-orm';
import { plants, wateringEvents } from '@/db/schema';
import type { PlanEvent } from '@/features/watering/domain/plan';
import type { Db } from './db';

export type EventSource = 'user' | 'notification' | 'import';
export type WateringAmount = 'little' | 'normal' | 'lot';
export type WateringEvent = typeof wateringEvents.$inferSelect;

/** Recomputes `plants.last_watered_at` from the newest watering event (null when there is none). */
function refreshLastWatered(tx: Db, plantId: string): void {
  const last = tx
    .select({ at: wateringEvents.at })
    .from(wateringEvents)
    .where(and(eq(wateringEvents.plantId, plantId), eq(wateringEvents.kind, 'water')))
    .orderBy(desc(wateringEvents.at))
    .get();
  tx.update(plants).set({ lastWateredAt: last?.at ?? null }).where(eq(plants.id, plantId)).run();
}

export type WaterEntry = { eventId: string; plantId: string; volumeMl: number | null; amount?: WateringAmount };

/** Register one or many waterings at once ("Regada" and "Regar todas", REQ-WAT-02/09). */
export function recordWatering(db: Db, entries: readonly WaterEntry[], atIso: string, source: EventSource): void {
  db.transaction((tx) => {
    for (const e of entries) {
      tx.insert(wateringEvents)
        .values({ id: e.eventId, plantId: e.plantId, at: atIso, kind: 'water', amount: e.amount ?? null, volumeMl: e.volumeMl, source })
        .run();
      refreshLastWatered(tx, e.plantId);
    }
  });
}

/** Postpone one day (`skip`) or "still wet, check in 2 days" (`check` + wet), REQ-WAT-04. */
export function recordSnooze(db: Db, eventId: string, plantId: string, kind: 'postpone' | 'still_wet', atIso: string, source: EventSource): void {
  db.insert(wateringEvents)
    .values(
      kind === 'postpone'
        ? { id: eventId, plantId, at: atIso, kind: 'skip', source }
        : { id: eventId, plantId, at: atIso, kind: 'check', soilFeedback: 'wet', source },
    )
    .run();
}

/**
 * "Was any still moist?" after "Regar todas" (REQ-WAT-09): the watering just registered by mistake is replaced by a
 * still-wet check. Only the event created moments ago is removed; older history is never touched.
 */
export function correctToStillWet(db: Db, wateringEventId: string, checkEventId: string, atIso: string): void {
  db.transaction((tx) => {
    const ev = tx.select().from(wateringEvents).where(eq(wateringEvents.id, wateringEventId)).get();
    if (!ev || ev.kind !== 'water') return;
    tx.delete(wateringEvents).where(eq(wateringEvents.id, wateringEventId)).run();
    tx.insert(wateringEvents).values({ id: checkEventId, plantId: ev.plantId, at: atIso, kind: 'check', soilFeedback: 'wet', source: 'user' }).run();
    refreshLastWatered(tx, ev.plantId);
  });
}

export function eventsFor(db: Db, plantIds: readonly string[]): Map<string, PlanEvent[]> {
  const out = new Map<string, PlanEvent[]>();
  if (plantIds.length === 0) return out;
  const rows = db.select().from(wateringEvents).where(inArray(wateringEvents.plantId, [...plantIds])).all();
  for (const r of rows) {
    if (r.kind !== 'water' && r.kind !== 'skip' && r.kind !== 'check') continue;
    const list = out.get(r.plantId) ?? [];
    list.push({ at: r.at, kind: r.kind, soilFeedback: r.soilFeedback });
    out.set(r.plantId, list);
  }
  return out;
}

/** History for the plant screen, newest first. */
export function history(db: Db, plantId: string, limit = 50): WateringEvent[] {
  return db.select().from(wateringEvents).where(eq(wateringEvents.plantId, plantId)).orderBy(desc(wateringEvents.at)).limit(limit).all();
}
