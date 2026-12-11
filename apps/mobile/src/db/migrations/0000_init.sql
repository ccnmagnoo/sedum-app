CREATE TABLE `entitlement_cache` (
	`id` integer PRIMARY KEY NOT NULL,
	`is_pro` integer,
	`checked_at` text,
	`install_id` text,
	CONSTRAINT "entitlement_singleton" CHECK("entitlement_cache"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE `id_history` (
	`id` text PRIMARY KEY NOT NULL,
	`plant_id` text,
	`at` text,
	`provider` text,
	`top_json` text,
	`chosen_species_id` text
);
--> statement-breakpoint
CREATE TABLE `locations` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text,
	`lat` real,
	`lon` real,
	`timezone` text,
	`hemisphere` text,
	`climate_zone` text,
	CONSTRAINT "locations_hemisphere" CHECK("locations"."hemisphere" IN ('N','S'))
);
--> statement-breakpoint
CREATE TABLE `photos` (
	`id` text PRIMARY KEY NOT NULL,
	`plant_id` text NOT NULL,
	`taken_at` text,
	`path` text,
	`width` integer,
	`height` integer,
	`note` text,
	`rosette_diameter_cm` real
);
--> statement-breakpoint
CREATE TABLE `plans` (
	`plant_id` text PRIMARY KEY NOT NULL,
	`computed_at` text,
	`due_date` text,
	`reminder` text,
	`volume_ml` real,
	`interval_days` integer,
	`interval_raw_days` integer,
	`shift_days` integer,
	`reasons_json` text,
	`weather_key` text
);
--> statement-breakpoint
CREATE TABLE `plants` (
	`id` text PRIMARY KEY NOT NULL,
	`species_id` text,
	`profile_id` text NOT NULL,
	`space_id` text,
	`name` text,
	`stage` text,
	`size_class` text,
	`pot_diameter_cm` real,
	`pot_height_cm` real,
	`pot_material` text,
	`has_drainage` integer,
	`substrate` text,
	`indoor` integer,
	`light` text,
	`rain_exposed` integer,
	`location_id` text,
	`calibration` real DEFAULT 1,
	`last_watered_at` text,
	`created_at` text,
	`archived_at` text,
	FOREIGN KEY (`space_id`) REFERENCES `spaces`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text
);
--> statement-breakpoint
CREATE TABLE `spaces` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`icon` text,
	`sort` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `watering_events` (
	`id` text PRIMARY KEY NOT NULL,
	`plant_id` text NOT NULL,
	`at` text NOT NULL,
	`kind` text NOT NULL,
	`amount` text,
	`volume_ml` real,
	`soil_feedback` text,
	`source` text,
	CONSTRAINT "watering_kind" CHECK("watering_events"."kind" IN ('water','skip','check')),
	CONSTRAINT "watering_amount" CHECK("watering_events"."amount" IS NULL OR "watering_events"."amount" IN ('little','normal','lot')),
	CONSTRAINT "watering_feedback" CHECK("watering_events"."soil_feedback" IS NULL OR "watering_events"."soil_feedback" IN ('wet','moist','dry','very_dry'))
);
--> statement-breakpoint
CREATE TABLE `weather_cache` (
	`cell_key` text PRIMARY KEY NOT NULL,
	`fetched_at` text,
	`payload_json` text
);
