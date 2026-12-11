import { asc, eq, max } from 'drizzle-orm';
import { plants, spaces } from '@/db/schema';
import type { Db } from './db';

/** Spaces (REQ-PLANT-06): Sala, Balcón… in the user's order. */
export type Space = { id: string; name: string; icon: string | null; sort: number };

export function listSpaces(db: Db): Space[] {
  return db.select().from(spaces).orderBy(asc(spaces.sort), asc(spaces.name)).all();
}

export function createSpace(db: Db, id: string, name: string, icon: string | null = null): Space {
  const top = db.select({ m: max(spaces.sort) }).from(spaces).get()?.m ?? -1;
  const row: Space = { id, name: name.trim(), icon, sort: top + 1 };
  db.insert(spaces).values(row).run();
  return row;
}

export function renameSpace(db: Db, id: string, name: string): void {
  db.update(spaces).set({ name: name.trim() }).where(eq(spaces.id, id)).run();
}

export function setSpaceIcon(db: Db, id: string, icon: string): void {
  db.update(spaces).set({ icon }).where(eq(spaces.id, id)).run();
}

/** Persists a new order: `ids` from first to last. */
export function reorderSpaces(db: Db, ids: readonly string[]): void {
  db.transaction((tx) => {
    ids.forEach((id, sort) => tx.update(spaces).set({ sort }).where(eq(spaces.id, id)).run());
  });
}

/** Removing a space never touches plants beyond unassigning them ("Sin espacio"). */
export function deleteSpace(db: Db, id: string): void {
  db.transaction((tx) => {
    tx.update(plants).set({ spaceId: null }).where(eq(plants.spaceId, id)).run();
    tx.delete(spaces).where(eq(spaces.id, id)).run();
  });
}
