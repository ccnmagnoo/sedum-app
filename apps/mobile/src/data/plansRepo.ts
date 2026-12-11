import { plans } from '@/db/schema';
import type { PlantPlan } from '@/features/watering/domain/plan';
import type { Db } from './db';

/** Persists computed plans (SPECS 5 `plans`): read by notifications today and by widgets in v1.1. */
export function savePlans(db: Db, list: readonly PlantPlan[], computedAt: string, weatherKey: string): void {
  if (list.length === 0) return;
  db.transaction((tx) => {
    for (const p of list) {
      const row = {
        plantId: p.plantId,
        computedAt,
        dueDate: p.dueDate,
        reminder: p.reminder,
        volumeMl: p.volumeMl,
        intervalDays: p.intervalDays,
        intervalRawDays: p.intervalRawDays,
        shiftDays: p.shiftDays,
        reasonsJson: JSON.stringify(p.reasons),
        weatherKey,
      };
      tx.insert(plans).values(row).onConflictDoUpdate({ target: plans.plantId, set: row }).run();
    }
  });
}

export function previousDueDates(db: Db): Map<string, string> {
  const out = new Map<string, string>();
  for (const r of db.select({ plantId: plans.plantId, dueDate: plans.dueDate }).from(plans).all()) {
    if (r.dueDate) out.set(r.plantId, r.dueDate);
  }
  return out;
}
