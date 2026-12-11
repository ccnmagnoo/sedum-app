import type { Species } from '@sedum/catalog';
import { addDays } from '@sedum/engine';
import type { PlantRecord } from '@/features/plants/domain/plant';
import { instantAtLocal } from '@/features/time/domain/localDate';
import { planForPlant, type PlanContext, type PlantPlan } from './plan';

export type ProjectedWatering = { plantId: string; date: string; reminder: PlantPlan['reminder']; volumeMl: number };

const MAX_STEPS = 64; // safety: a 2-day fern over 30 days needs 15

/**
 * Projected waterings for one plant over `days` days (REQ-WAT-05): the current plan, then each next one assuming
 * the plant is watered on its planned day. Days before today are shown as today (nothing is projected in the past).
 */
export function projectPlant(record: PlantRecord, species: Species | undefined, first: PlantPlan, ctx: PlanContext, generic: boolean, days = 30): ProjectedWatering[] {
  const end = addDays(ctx.today, days - 1);
  const out: ProjectedWatering[] = [];
  let plan = first;
  for (let i = 0; i < MAX_STEPS; i++) {
    const date = plan.dueDate < ctx.today ? ctx.today : plan.dueDate;
    if (date > end) break;
    out.push({ plantId: record.id, date, reminder: plan.reminder, volumeMl: plan.volumeMl });
    const watered = instantAtLocal(date, 12 * 60, ctx.timeZone).toISOString();
    const next = planForPlant({ ...record, lastWateredAt: watered }, species, [], { ...ctx, today: date }, generic);
    if (next.dueDate <= date) break; // defensive: engine always moves forward
    plan = next;
  }
  return out;
}

export type CalendarDay = { date: string; items: ProjectedWatering[]; totalMl: number };

/** Projection grouped by day, sorted (calendar dots and the day sheet). */
export function groupByDay(items: readonly ProjectedWatering[]): Map<string, CalendarDay> {
  const map = new Map<string, CalendarDay>();
  for (const it of items) {
    const day = map.get(it.date) ?? { date: it.date, items: [], totalMl: 0 };
    day.items.push(it);
    day.totalMl += it.volumeMl;
    map.set(it.date, day);
  }
  return new Map([...map.entries()].sort(([a], [b]) => (a < b ? -1 : 1)));
}
