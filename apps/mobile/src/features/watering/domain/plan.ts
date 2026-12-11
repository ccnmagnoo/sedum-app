import type { Species } from '@sedum/catalog';
import {
  addDays,
  computePlan,
  daysBetween,
  depletionSeries,
  extendWithPersistence,
  plantSchema,
  reserveFraction,
  resolveProfile,
  type DayWeatherInput,
  type Plan,
  type ProfileMap,
  type ReasonCode,
  type Reminder,
} from '@sedum/engine';
import { toEngineInput, type PlantRecord } from '@/features/plants/domain/plant';
import { localDateOfIso } from '@/features/time/domain/localDate';

/** Daily weather for a location, starting at `fromDate` (inclusive), `n` days. Offline: climatology (SPECS 9.2). */
export type WeatherSource = (fromDate: string, n: number) => DayWeatherInput[];

/** Watering event as the plan needs it (SPECS 5 `watering_events`). */
export type PlanEvent = { at: string; kind: 'water' | 'skip' | 'check'; soilFeedback: string | null };

/** Snoozes that move a plan without breaking it (REQ-WAT-04). */
export type Snooze = 'postponed' | 'still_wet';
const SNOOZE_DAYS: Record<Snooze, number> = { postponed: 1, still_wet: 2 };

export type PlantPlan = Plan & {
  plantId: string;
  /** Engine due date before any snooze. */
  engineDueDate: string;
  snooze: Snooze | null;
  lastWateredOn: string | null;
  /** Water reserve today, 0..1 (pot gauge, SPECS 6.13). */
  reserve: number;
};

export type PlanContext = {
  today: string;
  timeZone: string;
  weather: WeatherSource;
  routine: readonly number[];
  profiles: ProfileMap;
};

function snoozeOf(event: PlanEvent): Snooze | null {
  if (event.kind === 'skip') return 'postponed';
  if (event.kind === 'check' && (event.soilFeedback === 'wet' || event.soilFeedback === 'moist')) return 'still_wet';
  return null;
}

/** Latest snooze recorded after the last watering, with its local day. */
export function latestSnooze(events: readonly PlanEvent[], lastWateredAt: string | null, timeZone: string): { snooze: Snooze; on: string } | null {
  const after = events
    .filter((e) => e.kind !== 'water' && (lastWateredAt === null || e.at > lastWateredAt))
    .sort((a, b) => (a.at < b.at ? 1 : -1));
  for (const e of after) {
    const snooze = snoozeOf(e);
    const on = localDateOfIso(e.at, timeZone);
    if (snooze && on) return { snooze, on };
  }
  return null;
}

/**
 * Full plan for one plant (REQ-WAT-01): engine plan + snooze + today's reserve. A last watering in the future
 * (clock changes, imports) is treated as today: never water blindly.
 */
export function planForPlant(record: PlantRecord, species: Species | undefined, events: readonly PlanEvent[], ctx: PlanContext, generic: boolean): PlantPlan {
  const plant = toEngineInput(record, species);
  const rawLast = localDateOfIso(record.lastWateredAt, ctx.timeZone);
  const lastWateredOn = rawLast !== null && rawLast > ctx.today ? ctx.today : rawLast;
  const profile = resolveProfile(plant.profile, ctx.profiles);
  const from = lastWateredOn ?? ctx.today;
  const elapsed = daysBetween(from, ctx.today);
  const horizon = Math.max(elapsed, 0) + profile.maxDays + 1;
  const days = ctx.weather(addDays(from, 1), horizon);

  const plan = computePlan({ plant, lastWateredOn, today: ctx.today, days, routine: ctx.routine, genericProfile: generic, profiles: ctx.profiles });

  let dueDate = plan.dueDate;
  let reminder: Reminder = plan.reminder;
  let reasons: ReasonCode[] = plan.reasons;
  const snoozed = latestSnooze(events, record.lastWateredAt, ctx.timeZone);
  if (snoozed) {
    const until = addDays(snoozed.on, SNOOZE_DAYS[snoozed.snooze]);
    if (until > dueDate) dueDate = until;
    if (snoozed.snooze === 'still_wet') {
      reminder = 'CHECK';
      if (!reasons.includes('CHECK_SOIL_FIRST')) reasons = ['CHECK_SOIL_FIRST', ...reasons];
    }
  }

  let reserve = 0;
  if (plan.status === 'SCHEDULED' && lastWateredOn !== null) {
    const parsed = plantSchema.parse(plant);
    const series = depletionSeries(parsed, profile, extendWithPersistence(days, horizon), { horizon });
    reserve = elapsed === 0 ? 1 : reserveFraction(series[elapsed - 1] ?? 0, plan.rawMm);
  }

  return { ...plan, dueDate, reminder, reasons, plantId: record.id, engineDueDate: plan.dueDate, snooze: snoozed?.snooze ?? null, lastWateredOn, reserve };
}

/** Cache key: every input that changes the plan (SPECS 4.5: recompute only affected plants). */
export function planKey(record: PlantRecord, events: readonly PlanEvent[], ctx: Pick<PlanContext, 'today' | 'timeZone' | 'routine'>, weatherKey: string): string {
  const lastEvent = events.reduce<string>((m, e) => (e.at > m ? e.at : m), '');
  return JSON.stringify([record, lastEvent, ctx.today, ctx.timeZone, ctx.routine, weatherKey]);
}
