/** Reason codes (SPECS 6.9). The engine returns codes only; the UI translates `watering.reason.<CODE>`. */
export const REASON_CODES = [
  'HOT_WEEK',
  'COLD_WEEK',
  'RAIN_DELAY',
  'DORMANT_SEASON',
  'TERRACOTTA_DRIES_FAST',
  'CALIBRATED_SLOWER',
  'CALIBRATED_FASTER',
  'MIN_INTERVAL',
  'CHECK_SOIL_FIRST',
  'NO_DRAINAGE_REDUCED',
  'GENERIC_PROFILE',
  'ROUTINE_SHIFT',
] as const;
export type ReasonCode = (typeof REASON_CODES)[number];
