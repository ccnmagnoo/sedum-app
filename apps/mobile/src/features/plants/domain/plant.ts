import { PROFILES, profileStyle, type Species } from '@sedum/catalog';
import type { PlantInput, ProfileMap } from '@sedum/engine';
import { POT_PRESETS, type PotPreset } from '@sedum/shared/units';
import { z } from 'zod';

/** Plant as the app handles it, validated from the `plants` row (SPECS 5, REQ-PLANT-02). */
export const STAGES = ['seedling', 'young', 'mature'] as const;
export const SIZES = ['small', 'balanced', 'large'] as const;
export const MATERIALS = ['plastic', 'terracotta', 'glazed', 'concrete'] as const;
export const SUBSTRATES = ['cactus_mix', 'standard_mix', 'unknown'] as const;
export const INDOOR_LIGHTS = ['low', 'medium', 'bright', 'direct'] as const;
export const OUTDOOR_LIGHTS = ['shade', 'part_sun', 'full_sun'] as const;

export const plantRecordSchema = z.object({
  id: z.string().min(1),
  speciesId: z.string().nullable(),
  profileId: z.string().min(1),
  spaceId: z.string().nullable(),
  name: z.string().nullable(),
  stage: z.enum(STAGES).catch('mature'),
  sizeClass: z.enum(SIZES).catch('balanced'),
  potDiameterCm: z.number().min(2).max(120),
  potHeightCm: z.number().min(2).max(120),
  potMaterial: z.enum(MATERIALS).catch('plastic'),
  hasDrainage: z.boolean().catch(true),
  substrate: z.enum(SUBSTRATES).catch('unknown'),
  indoor: z.boolean().catch(true),
  light: z.enum([...INDOOR_LIGHTS, ...OUTDOOR_LIGHTS]).catch('medium'),
  rainExposed: z.boolean().nullable().catch(null),
  locationId: z.string().nullable(),
  calibration: z.number().min(0.5).max(2).catch(1),
  lastWateredAt: z.string().nullable(),
  createdAt: z.string().nullable(),
  archivedAt: z.string().nullable(),
});
export type PlantRecord = z.infer<typeof plantRecordSchema>;

/** "No sé" substrate → the safe default for the profile's style (REQ-ONB-02). */
export function effectiveSubstrate(record: Pick<PlantRecord, 'substrate' | 'profileId'>): 'cactus_mix' | 'standard_mix' {
  if (record.substrate !== 'unknown') return record.substrate;
  return profileStyle(record.profileId) === 'soak_and_drain' ? 'cactus_mix' : 'standard_mix';
}

/** Light must match indoor/outdoor; an inconsistent row falls back to a neutral value instead of failing. */
function effectiveLight(record: PlantRecord): PlantInput['light'] {
  const indoorOk = (INDOOR_LIGHTS as readonly string[]).includes(record.light);
  if (record.indoor) return indoorOk ? record.light : 'medium';
  return indoorOk ? 'part_sun' : record.light;
}

/** Profile id used by the engine: species overrides get their own entry (SPECS 7.1). */
export function engineProfileId(record: Pick<PlantRecord, 'profileId' | 'speciesId'>, species: Species | undefined): string {
  return species?.overrides ? `species:${species.id}` : record.profileId;
}

/** Bundled profiles plus one merged entry per species with overrides. */
export function profilesFor(speciesList: readonly Species[]): ProfileMap {
  const map: Record<string, ProfileMap[string]> = { ...PROFILES };
  for (const s of speciesList) {
    const base = PROFILES[s.profile_id];
    if (!s.overrides || !base) continue;
    const o = s.overrides;
    map[`species:${s.id}`] = {
      ...base,
      ...(o.kc !== undefined && { kc: o.kc }),
      ...(o.p !== undefined && { p: o.p }),
      ...(o.min_days !== undefined && { minDays: o.min_days }),
      ...(o.max_days !== undefined && { maxDays: o.max_days }),
      ...(o.dormant_factor !== undefined && { dormantFactor: o.dormant_factor }),
      ...(o.fill_eff !== undefined && { fillEff: o.fill_eff }),
      ...(o.tol_early !== undefined && { tolEarly: o.tol_early }),
      ...(o.tol_late !== undefined && { tolLate: o.tol_late }),
      ...(o.prefer_late !== undefined && { preferLate: o.prefer_late }),
    };
  }
  return map;
}

/** Row → engine input. */
export function toEngineInput(record: PlantRecord, species: Species | undefined): PlantInput {
  return {
    profile: engineProfileId(record, species),
    potDiameterCm: record.potDiameterCm,
    potHeightCm: record.potHeightCm,
    material: record.potMaterial,
    substrate: effectiveSubstrate(record),
    size: record.sizeClass,
    stage: record.stage,
    indoor: record.indoor,
    light: effectiveLight(record),
    drainage: record.hasDrainage,
    sip: false,
    ...(record.rainExposed !== null && { rainExposed: record.rainExposed }),
    calibration: record.calibration,
  };
}

/** Choices made in the quick-add flow (REQ-ONB-02); everything else takes smart defaults. */
export type QuickAddChoices = {
  id: string;
  speciesId: string | null;
  profileId: string;
  name: string | null;
  pot: PotPreset;
  spaceId: string | null;
  locationId: string | null;
  lastWateredAt: string | null;
  createdAt: string;
};

export function quickAddRecord(c: QuickAddChoices): PlantRecord {
  const pot = POT_PRESETS[c.pot];
  return plantRecordSchema.parse({
    id: c.id,
    speciesId: c.speciesId,
    profileId: c.profileId,
    spaceId: c.spaceId,
    name: c.name,
    stage: 'mature',
    sizeClass: 'balanced',
    potDiameterCm: pot.diameterCm,
    potHeightCm: pot.heightCm,
    potMaterial: 'plastic',
    hasDrainage: true,
    substrate: profileStyle(c.profileId) === 'soak_and_drain' ? 'cactus_mix' : 'standard_mix',
    indoor: true,
    light: 'medium',
    rainExposed: null,
    locationId: c.locationId,
    calibration: 1,
    lastWateredAt: c.lastWateredAt,
    createdAt: c.createdAt,
    archivedAt: null,
  });
}
