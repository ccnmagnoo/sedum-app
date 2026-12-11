import { dayOfYear } from './dates';
import { et0Hargreaves } from './et0';
import {
  HEADSPACE_CM,
  INDOOR_SCALE,
  LARGE_PLANT_TAW_F,
  LIGHT_F,
  MATERIAL_F,
  MAX_DEPLETION_FRACTION,
  OUTDOOR_F,
  RAIN_EFF,
  SEASON_DORMANT_C,
  SEASON_WARM_C,
  SIZE_F,
  STAGE,
  SUBSTRATE_AWC,
  type Profile,
} from './params';
import type { DayWeather, Plant } from './schemas';

/** f_season: 1 when Tmean >= 18 °C, dormantFactor when <= 8 °C, linear in between (SPECS 6.4). */
export function seasonFactor(profile: Profile, tmean: number): number {
  if (tmean >= SEASON_WARM_C) return 1;
  if (tmean <= SEASON_DORMANT_C) return profile.dormantFactor;
  return profile.dormantFactor + ((1 - profile.dormantFactor) * (tmean - SEASON_DORMANT_C)) / (SEASON_WARM_C - SEASON_DORMANT_C);
}

export function potGeometry(plant: Plant): { areaCm2: number; depthMm: number } {
  const r = plant.potDiameterCm / 2;
  return { areaCm2: Math.PI * r * r, depthMm: Math.max(plant.potHeightCm - HEADSPACE_CM, 1) * 10 };
}

/** TAW and RAW in mm (SPECS 6.5). */
export function substrateCapacity(plant: Plant, profile: Profile): { tawMm: number; rawMm: number } {
  const { depthMm } = potGeometry(plant);
  const tawMm = depthMm * SUBSTRATE_AWC[plant.substrate] * (plant.size === 'large' ? LARGE_PLANT_TAW_F : 1);
  const rawMm = tawMm * Math.min(profile.p * STAGE[plant.stage][1], MAX_DEPLETION_FRACTION);
  return { tawMm, rawMm };
}

export function dayOfYearOf(day: DayWeather): number {
  return day.doy ?? dayOfYear(day.date as string);
}

export function dayEt0(day: DayWeather): number {
  return day.et0Mm ?? et0Hargreaves(day.tmin, day.tmax, day.lat, dayOfYearOf(day));
}

function environmentFactor(plant: Plant): number {
  return plant.indoor
    ? INDOOR_SCALE * LIGHT_F[plant.light as keyof typeof LIGHT_F]
    : OUTDOOR_F[plant.light as keyof typeof OUTDOOR_F];
}

/** Container ET for one day (mm), before calibration (SPECS 6.4). */
export function dailyLoss(plant: Plant, profile: Profile, day: DayWeather): number {
  const f = profile.kc * STAGE[plant.stage][0] * SIZE_F[plant.size] * MATERIAL_F[plant.material] * environmentFactor(plant);
  return dayEt0(day) * f * seasonFactor(profile, (day.tmin + day.tmax) / 2);
}

export function receivesRain(plant: Plant): boolean {
  return !plant.indoor && (plant.rainExposed ?? true);
}

/** Cumulative depletion (mm) at the end of day k = 1..horizon after the last watering. */
export function depletionSeries(
  plant: Plant,
  profile: Profile,
  days: readonly DayWeather[],
  options: { calibration?: number; horizon?: number; ignoreRain?: boolean } = {},
): number[] {
  const cal = options.calibration ?? plant.calibration;
  const horizon = options.horizon ?? profile.maxDays;
  const rain = receivesRain(plant) && !options.ignoreRain;
  const out: number[] = [];
  let dep = 0;
  for (const d of days.slice(0, horizon)) {
    if (rain) dep = Math.max(0, dep - RAIN_EFF * d.rainMm);
    dep += dailyLoss(plant, profile, d) * cal;
    out.push(dep);
  }
  return out;
}
