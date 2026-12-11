import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';

export const DATABASE_NAME = 'sedum.db';

// Change listener powers drizzle's useLiveQuery: screens re-render when a row changes.
const sqlite = openDatabaseSync(DATABASE_NAME, { enableChangeListener: true });
// WAL for durability and concurrent reads (SPECS 4.9); enforce foreign keys.
sqlite.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });
