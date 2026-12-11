/// <reference types="node" />
// Test-only helper: Node APIs are fine here, never imported by app code.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/sql-js';
import initSqlJs from 'sql.js';
import * as schema from '@/db/schema';
import type { Db } from '@/data/db';

const MIGRATIONS_DIR = join(__dirname, '..', 'db', 'migrations');

/** In-memory SQLite with the app's real migrations applied (same SQL as the device). */
export async function testDb(): Promise<Db> {
  const SQL = await initSqlJs();
  const sqlite = new SQL.Database();
  sqlite.run('PRAGMA foreign_keys = ON;');
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    for (const stmt of readFileSync(join(MIGRATIONS_DIR, file), 'utf8').split('--> statement-breakpoint')) {
      if (stmt.trim()) sqlite.run(stmt);
    }
  }
  return drizzle(sqlite, { schema }) as unknown as Db;
}

let n = 0;
export const seqId = (prefix = 'id') => `${prefix}-${++n}`;
