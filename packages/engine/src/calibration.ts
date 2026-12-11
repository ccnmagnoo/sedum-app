import { z } from 'zod';
import { parseOrThrow } from './schemas';

export const SOIL_OBSERVATION = { wet: 0.25, moist: 0.6, dry: 1.0, very_dry: 1.3 } as const;
export type SoilObservation = keyof typeof SOIL_OBSERVATION;
export const CALIBRATION_MIN = 0.5;
export const CALIBRATION_MAX = 2.0;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

const inputSchema = z.object({
  calibration: z.number().min(CALIBRATION_MIN).max(CALIBRATION_MAX),
  modelFraction: z.number().min(0).max(10),
  observed: z.enum(['wet', 'moist', 'dry', 'very_dry']),
});

/**
 * Feedback loop (SPECS 6.8). modelFraction = depletion/RAW the model predicted at check time;
 * observed = what the user felt in the soil.
 */
export function updateCalibration(calibration: number, modelFraction: number, observed: SoilObservation): number {
  parseOrThrow(inputSchema, { calibration, modelFraction, observed }, 'calibration input');
  const ratio = clamp(SOIL_OBSERVATION[observed] / Math.max(modelFraction, 0.05), 0.5, 2.0);
  return clamp(calibration * Math.sqrt(ratio), CALIBRATION_MIN, CALIBRATION_MAX);
}

/** "More than 3 feedbacks in a row in the same direction" => suggest reviewing pot/light/substrate. */
export function suggestsReview(recent: readonly SoilObservation[]): 'SLOWER' | 'FASTER' | null {
  const last = recent.slice(-4);
  if (last.length < 4) return null;
  if (last.every((o) => o === 'wet' || o === 'moist')) return 'SLOWER';
  if (last.every((o) => o === 'very_dry')) return 'FASTER';
  return null;
}
