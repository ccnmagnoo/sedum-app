import {
  CHECK_THRESHOLD,
  DEFAULT_PROFILES,
  MIN_DOSE_FRACTION,
  MIN_VOLUME_ML,
  NO_DRAINAGE_F,
  SIP_FILL,
  type Profile,
  type ProfileMap,
} from './params';
import { pyRound } from './pyround';
import { snapToRoutine } from './routine';
import { daySchema, parseOrThrow, plantSchema, routineSchema, type DayWeather, type DayWeatherInput, type Plant, type PlantInput } from './schemas';
import { depletionSeries, potGeometry, substrateCapacity } from './water-balance';
import { EngineInputError } from './errors';
import { z } from 'zod';

export type Reminder = 'WATER' | 'CHECK';

export type WateringResult = {
  intervalDays: number;
  intervalRawDays: number;
  shiftDays: number;
  depletionMm: number;
  rawMm: number;
  tawMm: number;
  volumeMl: number;
  reminder: Reminder;
};

export type NextWateringOptions = {
  calibration?: number;
  lastWeekday?: number;
  routine?: readonly number[];
  profiles?: ProfileMap;
};

export function resolveProfile(id: string, profiles: ProfileMap = DEFAULT_PROFILES): Profile {
  const p = profiles[id];
  if (!p) throw new EngineInputError('Unknown profile', [`profile: "${id}"`]);
  return p;
}

/** Water volume (ml) for a given depletion at the watering day (SPECS 6.7). */
export function doseVolumeMl(plant: Plant, profile: Profile, depletionMm: number): number {
  const { tawMm, rawMm } = substrateCapacity(plant, profile);
  const doseMm = Math.min(Math.max(depletionMm, MIN_DOSE_FRACTION * rawMm), tawMm);
  const fill = plant.sip ? SIP_FILL : profile.fillEff;
  let vol = doseMm * potGeometry(plant).areaCm2 * 0.1 * fill;
  if (!plant.drainage) vol *= NO_DRAINAGE_F; // never leave standing water without a drain hole
  return Math.max(vol, MIN_VOLUME_ML);
}

/** First day k in [minDays, maxDays] whose depletion reaches RAW; maxDays if never. */
export function baseInterval(series: readonly number[], rawMm: number, profile: Profile): number {
  for (let k = profile.minDays; k <= profile.maxDays; k++) {
    if ((series[k - 1] as number) >= rawMm) return k;
  }
  return profile.maxDays;
}

/**
 * Core of the plan, a 1:1 port of `next_watering` in the reference.
 * days[0] is the first day AFTER the last watering and must cover the profile's maxDays.
 */
export function nextWatering(plantIn: PlantInput, daysIn: readonly DayWeatherInput[], options: NextWateringOptions = {}): WateringResult {
  const plant = parseOrThrow(plantSchema, plantIn, 'plant');
  const days = parseOrThrow(z.array(daySchema), daysIn, 'days') as DayWeather[];
  const profile = resolveProfile(plant.profile, options.profiles);
  if (days.length < profile.maxDays) {
    throw new EngineInputError('Not enough weather days', [`need ${profile.maxDays}, got ${days.length}`]);
  }
  const routine = options.routine ? parseOrThrow(routineSchema, options.routine, 'routine') : undefined;
  if (options.lastWeekday !== undefined) parseOrThrow(z.number().int().min(0).max(6), options.lastWeekday, 'lastWeekday');
  const cal = options.calibration ?? plant.calibration;
  parseOrThrow(z.number().min(0.5).max(2), cal, 'calibration');

  const { tawMm, rawMm } = substrateCapacity(plant, profile);
  const series = depletionSeries(plant, profile, days, { calibration: cal });
  const n = baseInterval(series, rawMm, profile);
  const k =
    routine && routine.length > 0 && options.lastWeekday !== undefined
      ? snapToRoutine(n, options.lastWeekday, new Set(routine), profile)
      : n;
  const dep = series[k - 1] as number;
  // CHECK = the model says the soil is still moist at the due day: ask the user to poke the soil.
  const reminder: Reminder = dep >= CHECK_THRESHOLD * rawMm ? 'WATER' : 'CHECK';
  return {
    intervalDays: k,
    intervalRawDays: n,
    shiftDays: k - n,
    depletionMm: pyRound(dep, 2),
    rawMm: pyRound(rawMm, 2),
    tawMm: pyRound(tawMm, 2),
    volumeMl: pyRound(doseVolumeMl(plant, profile, dep)),
    reminder,
  };
}
