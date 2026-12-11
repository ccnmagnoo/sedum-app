import { CLIMATE_ZONES, type ClimateZone, type Hemisphere } from '@sedum/catalog';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { locations } from '@/db/schema';
import type { Db } from './db';

/** v1 has one place, "home": its climate zone feeds the offline climatology (SPECS 6.3). */
export const HOME_LOCATION_ID = 'home';

export type HomeLocation = { zone: ClimateZone; hemisphere: Hemisphere; timeZone: string; lat: number | null };

const rowSchema = z.object({
  climateZone: z.enum(CLIMATE_ZONES),
  hemisphere: z.enum(['N', 'S']),
  timezone: z.string().min(1),
  lat: z.number().nullable(),
});

/** Countries mostly in the southern hemisphere: a first guess that the user can change. */
const SOUTHERN_REGIONS = new Set(['AR', 'AU', 'BO', 'BR', 'CL', 'NZ', 'PE', 'PY', 'UY', 'ZA', 'MZ', 'NA', 'BW', 'ZW', 'MG', 'AO', 'ZM', 'MW', 'LS', 'SZ']);

export function guessHemisphere(regionCode: string | null | undefined): Hemisphere {
  return regionCode && SOUTHERN_REGIONS.has(regionCode.toUpperCase()) ? 'S' : 'N';
}

export function defaultHome(timeZone: string, regionCode: string | null | undefined): HomeLocation {
  return { zone: 'temperate', hemisphere: guessHemisphere(regionCode), timeZone, lat: null };
}

export function loadHome(db: Db): HomeLocation | null {
  const row = db.select().from(locations).where(eq(locations.id, HOME_LOCATION_ID)).get();
  const parsed = rowSchema.safeParse(row);
  if (!parsed.success) return null;
  return { zone: parsed.data.climateZone, hemisphere: parsed.data.hemisphere, timeZone: parsed.data.timezone, lat: parsed.data.lat };
}

/** Coordinates are rounded to 0.1° before being stored (golden rule 6). */
export function saveHome(db: Db, home: HomeLocation): void {
  const lat = home.lat === null ? null : Math.round(home.lat * 10) / 10;
  const values = { id: HOME_LOCATION_ID, climateZone: home.zone, hemisphere: home.hemisphere, timezone: home.timeZone, lat };
  db.insert(locations)
    .values(values)
    .onConflictDoUpdate({ target: locations.id, set: { climateZone: values.climateZone, hemisphere: values.hemisphere, timezone: values.timezone, lat } })
    .run();
}
