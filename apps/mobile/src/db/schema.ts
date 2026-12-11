import { sql } from 'drizzle-orm';
import { check, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Local data model (SPECS 5). Dates are ISO-8601 UTC strings. Migrations are additive only (golden rule 10).

export const locations = sqliteTable(
  'locations',
  {
    id: text('id').primaryKey(),
    name: text('name'),
    lat: real('lat'), // rounded to 0.1°
    lon: real('lon'),
    timezone: text('timezone'),
    hemisphere: text('hemisphere'),
    climateZone: text('climate_zone'),
  },
  (t) => [check('locations_hemisphere', sql`${t.hemisphere} IN ('N','S')`)],
);

export const spaces = sqliteTable('spaces', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  icon: text('icon'),
  sort: integer('sort').notNull().default(0),
});

export const plants = sqliteTable('plants', {
  id: text('id').primaryKey(),
  speciesId: text('species_id'),
  profileId: text('profile_id').notNull(),
  spaceId: text('space_id').references(() => spaces.id),
  name: text('name'),
  stage: text('stage'),
  sizeClass: text('size_class'),
  potDiameterCm: real('pot_diameter_cm'),
  potHeightCm: real('pot_height_cm'),
  potMaterial: text('pot_material'),
  hasDrainage: integer('has_drainage', { mode: 'boolean' }),
  substrate: text('substrate'),
  indoor: integer('indoor', { mode: 'boolean' }),
  light: text('light'),
  rainExposed: integer('rain_exposed', { mode: 'boolean' }),
  locationId: text('location_id').references(() => locations.id),
  calibration: real('calibration').default(1.0),
  lastWateredAt: text('last_watered_at'),
  createdAt: text('created_at'),
  archivedAt: text('archived_at'),
});

export const wateringEvents = sqliteTable(
  'watering_events',
  {
    id: text('id').primaryKey(),
    plantId: text('plant_id').notNull(),
    at: text('at').notNull(),
    kind: text('kind').notNull(),
    amount: text('amount'),
    volumeMl: real('volume_ml'),
    soilFeedback: text('soil_feedback'),
    source: text('source'),
  },
  (t) => [
    check('watering_kind', sql`${t.kind} IN ('water','skip','check')`),
    check('watering_amount', sql`${t.amount} IS NULL OR ${t.amount} IN ('little','normal','lot')`),
    check('watering_feedback', sql`${t.soilFeedback} IS NULL OR ${t.soilFeedback} IN ('wet','moist','dry','very_dry')`),
  ],
);

export const plans = sqliteTable('plans', {
  plantId: text('plant_id').primaryKey(),
  computedAt: text('computed_at'),
  dueDate: text('due_date'),
  reminder: text('reminder'), // WATER | CHECK
  volumeMl: real('volume_ml'),
  intervalDays: integer('interval_days'),
  intervalRawDays: integer('interval_raw_days'),
  shiftDays: integer('shift_days'),
  reasonsJson: text('reasons_json'),
  weatherKey: text('weather_key'),
});

export const weatherCache = sqliteTable('weather_cache', {
  cellKey: text('cell_key').primaryKey(),
  fetchedAt: text('fetched_at'),
  payloadJson: text('payload_json'),
});

export const photos = sqliteTable('photos', {
  id: text('id').primaryKey(),
  plantId: text('plant_id').notNull(),
  takenAt: text('taken_at'),
  path: text('path'),
  width: integer('width'),
  height: integer('height'),
  note: text('note'),
  rosetteDiameterCm: real('rosette_diameter_cm'),
});

export const idHistory = sqliteTable('id_history', {
  id: text('id').primaryKey(),
  plantId: text('plant_id'),
  at: text('at'),
  provider: text('provider'),
  topJson: text('top_json'),
  chosenSpeciesId: text('chosen_species_id'),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value'),
});

export const entitlementCache = sqliteTable(
  'entitlement_cache',
  {
    id: integer('id').primaryKey(),
    isPro: integer('is_pro', { mode: 'boolean' }),
    checkedAt: text('checked_at'),
    installId: text('install_id'),
  },
  (t) => [check('entitlement_singleton', sql`${t.id} = 1`)],
);
