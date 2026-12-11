import { readSettings, serializeSetting, type Settings } from '@/features/settings/domain/settings';
import { settings } from '@/db/schema';
import type { Db } from './db';

export function loadSettings(db: Db): Settings {
  return readSettings(db.select().from(settings).all());
}

export function saveSetting<K extends keyof Settings>(db: Db, key: K, value: Settings[K]): void {
  const row = serializeSetting(key, value);
  db.insert(settings).values(row).onConflictDoUpdate({ target: settings.key, set: { value: row.value } }).run();
}
