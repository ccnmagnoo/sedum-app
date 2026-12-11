import { addDays, roundSummary, type RoundSummary } from '@sedum/engine';
import type { PlantPlan } from './plan';

/** A plant in today's round. `waiting` = its day was before today (shown without guilt, SPECS 19.9). */
export type RoundItem = { plan: PlantPlan; plantId: string; spaceId: string | null; waiting: boolean };
export type RoundGroup = { spaceId: string | null; items: RoundItem[] };
export type TodayRound = { summary: RoundSummary; groups: RoundGroup[]; upcoming: { date: string; plants: number }[] };

export type RoundPlant = { id: string; spaceId: string | null; name: string };
export type SpaceOrder = { id: string; sort: number };

/**
 * Today's round (REQ-WAT-09, SPECS 2.2 "Hoy"): due plants grouped by space in the user's order, plants without a
 * space last; then the next `upcomingDays` days with a plant count.
 */
export function todayRound(
  plants: readonly RoundPlant[],
  plans: ReadonlyMap<string, PlantPlan>,
  spaces: readonly SpaceOrder[],
  today: string,
  upcomingDays = 3,
): TodayRound {
  const order = new Map(spaces.map((s) => [s.id, s.sort]));
  const rank = (spaceId: string | null) => (spaceId !== null && order.has(spaceId) ? (order.get(spaceId) as number) : Number.MAX_SAFE_INTEGER);

  const due: RoundItem[] = [];
  const counts = new Map<string, number>();
  const lastUpcoming = addDays(today, upcomingDays);
  for (const p of plants) {
    const plan = plans.get(p.id);
    if (!plan) continue;
    const spaceId = p.spaceId !== null && order.has(p.spaceId) ? p.spaceId : null;
    if (plan.dueDate <= today) due.push({ plan, plantId: p.id, spaceId, waiting: plan.dueDate < today });
    else if (plan.dueDate <= lastUpcoming) counts.set(plan.dueDate, (counts.get(plan.dueDate) ?? 0) + 1);
  }

  const byName = new Map(plants.map((p) => [p.id, p.name]));
  due.sort((a, b) => rank(a.spaceId) - rank(b.spaceId) || (byName.get(a.plantId) ?? '').localeCompare(byName.get(b.plantId) ?? ''));

  const groups: RoundGroup[] = [];
  for (const item of due) {
    const last = groups[groups.length - 1];
    if (last && last.spaceId === item.spaceId) last.items.push(item);
    else groups.push({ spaceId: item.spaceId, items: [item] });
  }

  const upcoming = Array.from({ length: upcomingDays }, (_, i) => addDays(today, i + 1))
    .map((date) => ({ date, plants: counts.get(date) ?? 0 }))
    .filter((d) => d.plants > 0);

  // CHECK plants are in the round, but their volume is only a guide: the summary counts what may be poured.
  return { summary: roundSummary(due.map((d) => d.plan.volumeMl)), groups, upcoming };
}
