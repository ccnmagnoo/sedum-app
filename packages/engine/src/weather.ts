import { z } from 'zod';
import { daySchema, parseOrThrow, type DayWeather, type DayWeatherInput } from './schemas';
import { addDays, dayOfYear } from './dates';
import { dayEt0, dayOfYearOf } from './water-balance';

const PERSISTENCE_WINDOW = 7;

/**
 * Days beyond the forecast horizon: persistence of the mean of the last 7 days (SPECS 6.3).
 * The plan is recomputed on every weather refresh, so the error does not accumulate. No rain is assumed.
 */
export function extendWithPersistence(daysIn: readonly DayWeatherInput[], length: number): DayWeather[] {
  const days = parseOrThrow(z.array(daySchema), daysIn, 'days') as DayWeather[];
  if (days.length >= length || days.length === 0) return days.slice();
  const tail = days.slice(-PERSISTENCE_WINDOW);
  const mean = (f: (d: DayWeather) => number) => tail.reduce((s, d) => s + f(d), 0) / tail.length;
  const tmin = mean((d) => d.tmin);
  const tmax = mean((d) => d.tmax);
  const et0Mm = mean(dayEt0);
  const last = days[days.length - 1] as DayWeather;
  const out = days.slice();
  for (let i = 1; out.length < length; i++) {
    const date = last.date !== undefined ? addDays(last.date, i) : undefined;
    const doy = date !== undefined ? dayOfYear(date) : ((dayOfYearOf(last) + i - 1) % 365) + 1;
    out.push({ date, doy, tmin, tmax, rainMm: 0, et0Mm, lat: last.lat });
  }
  return out;
}
