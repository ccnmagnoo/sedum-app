import { randomUUID } from 'expo-crypto';
import { db } from '@/db/client';
import type { Db } from '@/data/db';
import { correctToStillWet, recordSnooze, recordWatering, type EventSource, type WateringAmount } from '@/data/eventsRepo';
import { saveHome, type HomeLocation } from '@/data/locationRepo';
import { addPhoto, archivePlant, createPlant, updatePlant, type PlantPatch } from '@/data/plantsRepo';
import { saveSetting } from '@/data/settingsRepo';
import { createSpace, deleteSpace, renameSpace, reorderSpaces, setSpaceIcon } from '@/data/spacesRepo';
import { suggestSpaceIcon } from '@/features/spaces/domain/spaceIcon';
import type { SpaceGlyph } from '@/theme/glyphs';
import { quickAddRecord, type QuickAddChoices } from '@/features/plants/domain/plant';
import type { Settings } from '@/features/settings/domain/settings';
import { instantAtLocal } from '@/features/time/domain/localDate';
import { useAppStore } from '@/state/appStore';
import { savePlantPhoto, type PickedPhoto } from './photos';

/**
 * Every write goes through here: repository call, then `bump()` so screens rebuild and reminders are rescheduled.
 * Business rules live in the domain and repositories, not in components (CLAUDE.md).
 */
const database = db as unknown as Db;
const nowIso = () => new Date().toISOString();
const bump = () => useAppStore.getState().bump();

export const newId = (): string => randomUUID();

export type WaterTarget = { plantId: string; volumeMl: number | null; amount?: WateringAmount };

/** Returns the created event ids, so "still moist?" can correct exactly these waterings. */
export function water(targets: readonly WaterTarget[], options: { date?: string; timeZone?: string; source?: EventSource } = {}): Map<string, string> {
  const at = options.date && options.timeZone ? instantAtLocal(options.date, 12 * 60, options.timeZone).toISOString() : nowIso();
  const ids = new Map(targets.map((t) => [t.plantId, newId()]));
  recordWatering(
    database,
    targets.map((t) => ({ eventId: ids.get(t.plantId) as string, plantId: t.plantId, volumeMl: t.volumeMl, ...(t.amount && { amount: t.amount }) })),
    at,
    options.source ?? 'user',
  );
  bump();
  return ids;
}

export function snooze(plantId: string, kind: 'postpone' | 'still_wet', source: EventSource = 'user'): void {
  recordSnooze(database, newId(), plantId, kind, nowIso(), source);
  bump();
}

export function markStillWet(wateringEventIds: readonly string[]): void {
  for (const id of wateringEventIds) correctToStillWet(database, id, newId(), nowIso());
  bump();
}

export type NewPlant = Omit<QuickAddChoices, 'id' | 'createdAt'> & { photo: PickedPhoto | null };

/** Quick add (REQ-ONB-02). The plant is saved first; a photo failure never loses it. */
export async function addPlant(input: NewPlant): Promise<{ id: string; photoSaved: boolean }> {
  const id = newId();
  const { photo, ...choices } = input;
  createPlant(database, quickAddRecord({ ...choices, id, createdAt: nowIso() }), newId());
  bump();
  if (!photo) return { id, photoSaved: true };
  try {
    const photoId = newId();
    const saved = await savePlantPhoto(photo, id, photoId);
    addPhoto(database, { id: photoId, plantId: id, takenAt: nowIso(), path: saved.path, width: saved.width, height: saved.height });
    bump();
    return { id, photoSaved: true };
  } catch {
    return { id, photoSaved: false };
  }
}

export async function addCoverPhoto(plantId: string, photo: PickedPhoto): Promise<boolean> {
  try {
    const photoId = newId();
    const saved = await savePlantPhoto(photo, plantId, photoId);
    addPhoto(database, { id: photoId, plantId, takenAt: nowIso(), path: saved.path, width: saved.width, height: saved.height });
    bump();
    return true;
  } catch {
    return false;
  }
}

export function editPlant(id: string, patch: PlantPatch): void {
  updatePlant(database, id, patch);
  bump();
}

export function archive(id: string): void {
  archivePlant(database, id, nowIso());
  bump();
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  saveSetting(database, key, value);
  bump();
}

export function setHome(home: HomeLocation): void {
  saveHome(database, home);
  bump();
}

export const spaces = {
  /** New space; the icon is suggested from the name ("Baño" → bath) unless one is chosen. */
  create(name: string, icon: SpaceGlyph = suggestSpaceIcon(name)): string {
    const id = newId();
    createSpace(database, id, name, icon);
    bump();
    return id;
  },
  setIcon(id: string, icon: SpaceGlyph) {
    setSpaceIcon(database, id, icon);
    bump();
  },
  rename(id: string, name: string) {
    renameSpace(database, id, name);
    bump();
  },
  reorder(ids: readonly string[]) {
    reorderSpaces(database, ids);
    bump();
  },
  remove(id: string) {
    deleteSpace(database, id);
    bump();
  },
};
