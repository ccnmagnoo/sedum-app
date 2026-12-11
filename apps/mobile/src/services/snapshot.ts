import { climatologyDays, climatologyKey, profileStyle, SPECIES, type Species } from '@sedum/catalog';
import { defaultHome, loadHome, type HomeLocation } from '@/data/locationRepo';
import type { Db } from '@/data/db';
import { eventsFor } from '@/data/eventsRepo';
import { coverPhotos, listActivePlants } from '@/data/plantsRepo';
import { loadSettings } from '@/data/settingsRepo';
import { listSpaces, type Space } from '@/data/spacesRepo';
import { profilesFor, type PlantRecord } from '@/features/plants/domain/plant';
import type { Settings } from '@/features/settings/domain/settings';
import { localDateIn } from '@/features/time/domain/localDate';
import { planForPlant, planKey, type PlanContext, type PlantPlan, type WeatherSource } from '@/features/watering/domain/plan';
import { todayRound, type TodayRound } from '@/features/watering/domain/round';

export const SPECIES_BY_ID: ReadonlyMap<string, Species> = new Map(SPECIES.map((s) => [s.id, s]));
const PROFILES = profilesFor(SPECIES);

/** Everything a screen needs, computed from the database in one pass. */
export type Snapshot = {
  settings: Settings;
  home: HomeLocation;
  hasHome: boolean;
  today: string;
  spaces: Space[];
  plants: PlantRecord[];
  plans: Map<string, PlantPlan>;
  covers: Map<string, string>;
  round: TodayRound;
  ctx: PlanContext;
  weatherKey: string;
};

export function weatherFor(home: HomeLocation): WeatherSource {
  return (fromDate, n) => climatologyDays({ zone: home.zone, hemisphere: home.hemisphere, fromDate, n, ...(home.lat !== null && { lat: home.lat }) });
}

/** A plant uses a generic profile when it has no catalog species (growth form chosen by the user). */
export function isGeneric(p: PlantRecord): boolean {
  return p.speciesId === null || !SPECIES_BY_ID.has(p.speciesId);
}

export function isSoakAndDrain(p: PlantRecord): boolean {
  return profileStyle(p.profileId) === 'soak_and_drain';
}

/** Memo of plans by input key: only plants whose inputs changed are recomputed (SPECS 4.5). */
export class PlanCache {
  private readonly map = new Map<string, PlantPlan>();
  get(key: string, compute: () => PlantPlan): PlantPlan {
    const hit = this.map.get(key);
    if (hit) return hit;
    const plan = compute();
    this.map.set(key, plan);
    if (this.map.size > 2000) this.map.delete(this.map.keys().next().value as string);
    return plan;
  }
}

export function buildSnapshot(db: Db, now: Date, device: { timeZone: string; regionCode: string | null }, cache: PlanCache): Snapshot {
  const settings = loadSettings(db);
  const stored = loadHome(db);
  const home = stored ?? defaultHome(device.timeZone, device.regionCode);
  const today = localDateIn(now, home.timeZone);
  const spaces = listSpaces(db);
  const plants = listActivePlants(db);
  const events = eventsFor(
    db,
    plants.map((p) => p.id),
  );
  const ctx: PlanContext = { today, timeZone: home.timeZone, weather: weatherFor(home), routine: settings.routineWeekdays, profiles: PROFILES };
  const weatherKey = climatologyKey(home.zone, home.hemisphere);

  const plans = new Map<string, PlantPlan>();
  for (const p of plants) {
    const ev = events.get(p.id) ?? [];
    const species = p.speciesId ? SPECIES_BY_ID.get(p.speciesId) : undefined;
    plans.set(
      p.id,
      cache.get(planKey(p, ev, ctx, weatherKey), () => planForPlant(p, species, ev, ctx, isGeneric(p))),
    );
  }
  const round = todayRound(
    plants.map((p) => ({ id: p.id, spaceId: p.spaceId, name: p.name ?? '' })),
    plans,
    spaces,
    today,
  );
  return { settings, home, hasHome: stored !== null, today, spaces, plants, plans, covers: coverPhotos(db), round, ctx, weatherKey };
}
