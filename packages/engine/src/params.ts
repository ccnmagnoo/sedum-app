/**
 * Initial parameters (SPECS 6.6). Mirror of reference/watering_reference.py — golden rule 3:
 * change the reference first, regenerate fixtures, then update these numbers.
 */
export type Profile = {
  kc: number; // container crop coefficient
  p: number; // allowed depletion before watering (0..1 of TAW)
  minDays: number;
  maxDays: number;
  dormantFactor: number; // kc multiplier when Tmean <= 8 °C
  fillEff: number; // volume multiplier (1.2 soak-and-drain, 1.0 moist)
  tolEarly: number; // routine: days the plan may move earlier
  tolLate: number; // routine: days the plan may move later
  preferLate: boolean; // tie-break toward the safe side
};

export const DEFAULT_PROFILES = {
  succulent_rosette: { kc: 0.33, p: 0.8, minDays: 5, maxDays: 28, dormantFactor: 0.55, fillEff: 1.2, tolEarly: 1, tolLate: 3, preferLate: true },
  succulent_shade: { kc: 0.3, p: 0.75, minDays: 7, maxDays: 28, dormantFactor: 0.7, fillEff: 1.2, tolEarly: 1, tolLate: 3, preferLate: true },
  cactus: { kc: 0.17, p: 0.85, minDays: 7, maxDays: 45, dormantFactor: 0.4, fillEff: 1.2, tolEarly: 2, tolLate: 7, preferLate: true },
  tropical_foliage: { kc: 0.7, p: 0.4, minDays: 3, maxDays: 14, dormantFactor: 0.7, fillEff: 1.1, tolEarly: 1, tolLate: 2, preferLate: false },
  fern_moist: { kc: 0.9, p: 0.2, minDays: 2, maxDays: 7, dormantFactor: 0.8, fillEff: 1.0, tolEarly: 1, tolLate: 0, preferLate: false },
} as const satisfies Record<string, Profile>;

export type DefaultProfileId = keyof typeof DEFAULT_PROFILES;
export type ProfileMap = Readonly<Record<string, Profile>>;

export const SUBSTRATE_AWC = { cactus_mix: 0.12, standard_mix: 0.22 } as const;
export const MATERIAL_F = { plastic: 1.0, terracotta: 1.3, glazed: 0.95, concrete: 1.15 } as const;
export const LIGHT_F = { low: 0.55, medium: 0.8, bright: 1.0, direct: 1.15 } as const;
export const OUTDOOR_F = { shade: 0.7, part_sun: 0.9, full_sun: 1.0 } as const;
export const SIZE_F = { small: 0.75, balanced: 1.0, large: 1.3 } as const;
/** (kc multiplier, p multiplier) per stage. */
export const STAGE = { seedling: [0.8, 0.6], young: [0.9, 0.85], mature: [1.0, 1.0] } as const;

export const INDOOR_SCALE = 0.34; // indoor ET as a fraction of outdoor ET0
export const RAIN_EFF = 0.6; // share of rain that reaches an exposed pot
export const HEADSPACE_CM = 1.5;
export const LARGE_PLANT_TAW_F = 0.8;
export const MAX_DEPLETION_FRACTION = 0.95;
export const CHECK_THRESHOLD = 0.6; // below 60 % of RAW at the due day => CHECK
export const MIN_DOSE_FRACTION = 0.6; // dose never below 60 % of a full RAW dose
export const SIP_FILL = 0.6;
export const NO_DRAINAGE_F = 0.5;
export const MIN_VOLUME_ML = 5;
export const SEASON_WARM_C = 18;
export const SEASON_DORMANT_C = 8;
