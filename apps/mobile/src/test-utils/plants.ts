import { addDays, type DayWeatherInput } from '@sedum/engine';
import { profilesFor, quickAddRecord, type PlantRecord, type QuickAddChoices } from '@/features/plants/domain/plant';
import type { PlanContext, WeatherSource } from '@/features/watering/domain/plan';

/** Steady warm weather (Tmean 23 °C, no rain) at Santiago's latitude: deterministic plans for tests. */
export function steadyWeather(tmin = 16, tmax = 30, rainMm = 0, lat = -33.4): WeatherSource {
  return (from, n) => Array.from({ length: n }, (_, i): DayWeatherInput => ({ date: addDays(from, i), tmin, tmax, rainMm, lat }));
}

export function makePlant(over: Partial<QuickAddChoices> = {}, record: Partial<PlantRecord> = {}): PlantRecord {
  return {
    ...quickAddRecord({
      id: 'p1',
      speciesId: null,
      profileId: 'succulent_rosette',
      name: 'Echeveria',
      pot: 'M',
      spaceId: null,
      locationId: null,
      lastWateredAt: '2026-12-01T13:00:00.000Z',
      createdAt: '2026-11-01T13:00:00.000Z',
      ...over,
    }),
    ...record,
  };
}

export function makeContext(over: Partial<PlanContext> = {}): PlanContext {
  return { today: '2026-12-05', timeZone: 'America/Santiago', weather: steadyWeather(), routine: [], profiles: profilesFor([]), ...over };
}
