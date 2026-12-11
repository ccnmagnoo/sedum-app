import { addDays, type DayWeatherInput } from '@sedum/engine';
import { z } from 'zod';
import climateJson from '../climate-zones.json';

/** Offline climatology (SPECS 6.3, 9.2 `ClimatologyProvider`): monthly normals of one station per zone. */
export const CLIMATE_ZONES = ['tropical', 'arid', 'mediterranean', 'temperate', 'cold'] as const;
export type ClimateZone = (typeof CLIMATE_ZONES)[number];
export type Hemisphere = 'N' | 'S';

const months = (min: number, max: number) => z.array(z.number().min(min).max(max)).length(12);

const zoneSchema = z
  .object({
    station: z.string().min(1),
    country: z.string().length(2),
    lat: z.number().min(-66).max(66),
    period: z.string().min(1),
    source: z.string().min(1),
    review_status: z.enum(['draft', 'reviewed']),
    tmax_c: months(-40, 50),
    tmin_c: months(-50, 40),
    rain_mm: months(0, 1500),
  })
  .strict()
  .refine((z) => z.tmin_c.every((t, i) => t <= (z.tmax_c[i] as number)), { message: 'tmin must be <= tmax every month' });

export const climateFileSchema = z.object(Object.fromEntries(CLIMATE_ZONES.map((k) => [k, zoneSchema])) as Record<ClimateZone, typeof zoneSchema>).strict();
export type ClimateNormals = z.infer<typeof zoneSchema>;

export const CLIMATE: Readonly<Record<ClimateZone, ClimateNormals>> = climateFileSchema.parse(climateJson);

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
function daysInMonth(year: number, month0: number): number {
  return [31, isLeap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month0] as number;
}

const mod12 = (m: number) => ((m % 12) + 12) % 12;

/**
 * Temperature on a day, linearly interpolated between the mid-points of neighbouring months so there is no jump on
 * the 1st of each month. `shift` = 6 when the user's hemisphere differs from the station's (seasons inverted).
 */
function interpolated(values: readonly number[], year: number, month0: number, day: number, shift: number): number {
  const len = daysInMonth(year, month0);
  const mid = (len + 1) / 2;
  const here = values[mod12(month0 + shift)] as number;
  if (day === mid) return here;
  const otherMonth = day < mid ? month0 - 1 : month0 + 1;
  const otherYear = otherMonth < 0 ? year - 1 : otherMonth > 11 ? year + 1 : year;
  const otherLen = daysInMonth(otherYear, mod12(otherMonth));
  const span = (len + otherLen) / 2;
  const t = Math.abs(day - mid) / span;
  const other = values[mod12(otherMonth + shift)] as number;
  return Math.round((here + (other - here) * t) * 10) / 10;
}

export type ClimatologyQuery = {
  zone: ClimateZone;
  hemisphere: Hemisphere;
  /** User latitude (rounded to 0.1°) when known; otherwise the station's latitude mirrored into the user's hemisphere. */
  lat?: number;
  fromDate: string;
  n: number;
};

/** Daily weather from monthly normals; rain is spread evenly over the month. Pure and deterministic. */
export function climatologyDays(q: ClimatologyQuery): DayWeatherInput[] {
  const normals = CLIMATE[q.zone];
  const stationHemisphere: Hemisphere = normals.lat < 0 ? 'S' : 'N';
  const shift = stationHemisphere === q.hemisphere ? 0 : 6;
  const lat = q.lat ?? (q.hemisphere === 'S' ? -Math.abs(normals.lat) : Math.abs(normals.lat));
  const out: DayWeatherInput[] = [];
  for (let i = 0; i < q.n; i++) {
    const date = addDays(q.fromDate, i);
    const [y, m, d] = date.split('-').map(Number) as [number, number, number];
    const month0 = m - 1;
    const tmax = interpolated(normals.tmax_c, y, month0, d, shift);
    const tmin = Math.min(interpolated(normals.tmin_c, y, month0, d, shift), tmax);
    const rainMm = Math.round(((normals.rain_mm[mod12(month0 + shift)] as number) / daysInMonth(y, month0)) * 100) / 100;
    out.push({ date, tmin, tmax, rainMm, lat });
  }
  return out;
}

/** Stable key of the weather inputs, for plan caching (SPECS 5 `plans.weather_key`). */
export function climatologyKey(zone: ClimateZone, hemisphere: Hemisphere): string {
  return `climatology:${zone}:${hemisphere}`;
}
