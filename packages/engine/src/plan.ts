import { z } from 'zod';
import { addDays, daysBetween, weekday } from './dates';
import { EngineInputError } from './errors';
import { DEFAULT_PROFILES, MIN_DOSE_FRACTION, type ProfileMap } from './params';
import { pyRound } from './pyround';
import type { ReasonCode } from './reasons';
import { daySchema, isoDateSchema, parseOrThrow, plantSchema, routineSchema, type DayWeather, type DayWeatherInput, type Plant, type PlantInput } from './schemas';
import { baseInterval, doseVolumeMl, nextWatering, resolveProfile, type Reminder } from './watering';
import { depletionSeries, receivesRain, seasonFactor, substrateCapacity } from './water-balance';
import { extendWithPersistence } from './weather';

export type PlanInput = {
  plant: PlantInput;
  /** Local date of the last watering (YYYY-MM-DD) or null for "I don't remember". */
  lastWateredOn: string | null;
  /** Local "today" of the plant's location. The engine never reads the clock. */
  today: string;
  /** Daily weather starting the day AFTER the last watering. Shorter lists are extended by persistence. */
  days: readonly DayWeatherInput[];
  routine?: readonly number[];
  /** True when the profile came from a genus/family/growth-form fallback (SPECS 7.1). */
  genericProfile?: boolean;
  profiles?: ProfileMap;
};

export type PlanStatus = 'SCHEDULED' | 'OVERDUE_UNKNOWN';

export type Plan = {
  status: PlanStatus;
  dueDate: string;
  reminder: Reminder;
  volumeMl: number;
  intervalDays: number;
  intervalRawDays: number;
  shiftDays: number;
  depletionMm: number;
  rawMm: number;
  reasons: ReasonCode[];
};

const planInputSchema = z.object({
  lastWateredOn: isoDateSchema.nullable(),
  today: isoDateSchema,
  days: z.array(daySchema),
  routine: routineSchema.optional(),
  genericProfile: z.boolean().optional(),
});

/** Plan for when the last watering is unknown or too old: CHECK today, never water blindly (SPECS 6.9). */
function overdueUnknownPlan(plant: Plant, input: PlanInput, profiles: ProfileMap): Plan {
  const profile = resolveProfile(plant.profile, profiles);
  const { rawMm } = substrateCapacity(plant, profile);
  const reasons: ReasonCode[] = ['CHECK_SOIL_FIRST'];
  if (!plant.drainage) reasons.push('NO_DRAINAGE_REDUCED');
  if (input.genericProfile) reasons.push('GENERIC_PROFILE');
  return {
    status: 'OVERDUE_UNKNOWN',
    dueDate: input.today,
    reminder: 'CHECK',
    volumeMl: pyRound(doseVolumeMl(plant, profile, MIN_DOSE_FRACTION * rawMm)),
    intervalDays: 0,
    intervalRawDays: 0,
    shiftDays: 0,
    depletionMm: 0,
    rawMm: pyRound(rawMm, 2),
    reasons,
  };
}

/**
 * Full plan for one plant: dates, dose, reminder type and reason codes.
 * Pure: "today" comes in as a parameter.
 */
export function computePlan(input: PlanInput): Plan {
  const plant = parseOrThrow(plantSchema, input.plant, 'plant');
  const parsed = parseOrThrow(planInputSchema, input, 'plan input');
  const profiles = input.profiles ?? DEFAULT_PROFILES;
  const profile = resolveProfile(plant.profile, profiles);

  if (parsed.lastWateredOn === null) return overdueUnknownPlan(plant, input, profiles);
  const elapsed = daysBetween(parsed.lastWateredOn, parsed.today);
  if (elapsed < 0) throw new EngineInputError('Invalid plan input', ['lastWateredOn is after today']);
  if (elapsed > profile.maxDays) return overdueUnknownPlan(plant, input, profiles);
  if (parsed.days.length === 0) throw new EngineInputError('Invalid plan input', ['days must not be empty']);

  const days = extendWithPersistence(parsed.days as DayWeather[], profile.maxDays);
  const routine = parsed.routine ?? [];
  const r = nextWatering(plant, days, {
    profiles,
    routine,
    lastWeekday: weekday(parsed.lastWateredOn),
  });
  return {
    status: 'SCHEDULED',
    dueDate: addDays(parsed.lastWateredOn, r.intervalDays),
    reminder: r.reminder,
    volumeMl: r.volumeMl,
    intervalDays: r.intervalDays,
    intervalRawDays: r.intervalRawDays,
    shiftDays: r.shiftDays,
    depletionMm: r.depletionMm,
    rawMm: r.rawMm,
    reasons: reasonsFor(plant, days, r, parsed.genericProfile ?? false, profiles),
  };
}

function reasonsFor(
  plant: Plant,
  days: readonly DayWeather[],
  r: ReturnType<typeof nextWatering>,
  generic: boolean,
  profiles: ProfileMap,
): ReasonCode[] {
  const profile = resolveProfile(plant.profile, profiles);
  const { rawMm } = substrateCapacity(plant, profile);
  const series = depletionSeries(plant, profile, days);
  const reasons: ReasonCode[] = [];

  if (r.shiftDays !== 0) reasons.push('ROUTINE_SHIFT');
  if (r.reminder === 'CHECK') reasons.push('CHECK_SOIL_FIRST');
  const n = r.intervalRawDays;
  if (n === profile.minDays && n > 1 && (series[n - 2] as number) >= rawMm) reasons.push('MIN_INTERVAL');
  if (receivesRain(plant) && days.slice(0, n).some((d) => d.rainMm > 0)) {
    const dry = baseInterval(depletionSeries(plant, profile, days, { ignoreRain: true }), rawMm, profile);
    if (dry < n) reasons.push('RAIN_DELAY');
  }
  const window = days.slice(0, r.intervalDays);
  const meanSeason = window.reduce((s, d) => s + seasonFactor(profile, (d.tmin + d.tmax) / 2), 0) / window.length;
  if (meanSeason < 1) reasons.push('DORMANT_SEASON');
  if (plant.material === 'terracotta') reasons.push('TERRACOTTA_DRIES_FAST');
  if (plant.calibration < 1) reasons.push('CALIBRATED_SLOWER');
  if (plant.calibration > 1) reasons.push('CALIBRATED_FASTER');
  if (!plant.drainage) reasons.push('NO_DRAINAGE_REDUCED');
  if (generic) reasons.push('GENERIC_PROFILE');
  return reasons;
}
