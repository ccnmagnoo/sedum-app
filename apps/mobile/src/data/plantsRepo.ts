import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import { photos, plants, wateringEvents } from '@/db/schema';
import { plantRecordSchema, type PlantRecord } from '@/features/plants/domain/plant';
import type { Db } from './db';

type PlantRow = typeof plants.$inferSelect;

/** Row → validated record; rows that cannot be read are skipped (and reported), never deleted. */
export function toRecord(row: PlantRow): PlantRecord | null {
  const r = plantRecordSchema.safeParse(row);
  return r.success ? r.data : null;
}

export function listActivePlants(db: Db): PlantRecord[] {
  const rows = db.select().from(plants).where(isNull(plants.archivedAt)).orderBy(asc(plants.createdAt)).all();
  return rows.map(toRecord).filter((r): r is PlantRecord => r !== null);
}

export function getPlant(db: Db, id: string): PlantRecord | null {
  const row = db.select().from(plants).where(eq(plants.id, id)).get();
  return row ? toRecord(row) : null;
}

/**
 * Creates a plant. A known last watering is also recorded as a watering event, so history and plan agree.
 */
export function createPlant(db: Db, record: PlantRecord, eventId: string | null): void {
  db.transaction((tx) => {
    tx.insert(plants).values(record).run();
    if (record.lastWateredAt && eventId) {
      tx.insert(wateringEvents).values({ id: eventId, plantId: record.id, at: record.lastWateredAt, kind: 'water', source: 'user' }).run();
    }
  });
}

/** Editable fields ("Afina el cuidado", REQ-PLANT-04). Identity, dates and history are not editable here. */
export type PlantPatch = Partial<
  Pick<
    PlantRecord,
    'name' | 'speciesId' | 'profileId' | 'spaceId' | 'stage' | 'sizeClass' | 'potDiameterCm' | 'potHeightCm' | 'potMaterial' | 'hasDrainage' | 'substrate' | 'indoor' | 'light' | 'rainExposed'
  >
>;

export function updatePlant(db: Db, id: string, patch: PlantPatch): void {
  const current = getPlant(db, id);
  if (!current) return;
  const next = plantRecordSchema.parse({ ...current, ...patch });
  db.update(plants).set(next).where(eq(plants.id, id)).run();
}

/** Archive keeps the plant, its history and photos (golden rule 10). */
export function archivePlant(db: Db, id: string, atIso: string): void {
  db.update(plants).set({ archivedAt: atIso }).where(eq(plants.id, id)).run();
}

export function addPhoto(db: Db, photo: { id: string; plantId: string; takenAt: string; path: string; width: number; height: number }): void {
  db.insert(photos).values(photo).run();
}

/** Cover photo = newest photo of each plant. */
export function coverPhotos(db: Db): Map<string, string> {
  const rows = db.select({ plantId: photos.plantId, path: photos.path, takenAt: photos.takenAt }).from(photos).orderBy(desc(photos.takenAt)).all();
  const out = new Map<string, string>();
  for (const r of rows) if (r.path && !out.has(r.plantId)) out.set(r.plantId, r.path);
  return out;
}

export function plantsInSpace(db: Db, spaceId: string): number {
  return db.select({ id: plants.id }).from(plants).where(and(eq(plants.spaceId, spaceId), isNull(plants.archivedAt))).all().length;
}
