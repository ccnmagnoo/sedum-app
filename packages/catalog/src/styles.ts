import profilesJson from '../profiles.json';
import { profilesFileSchema, type ProfileData } from './schema';

export type WateringStyle = ProfileData['style'];

const STYLES: Readonly<Record<string, WateringStyle>> = Object.fromEntries(
  Object.entries(profilesFileSchema.parse(profilesJson)).map(([id, p]) => [id, p.style]),
);

/** Watering style of a profile (soak-and-drain guide, REQ-WAT-07; default substrate, REQ-ONB-02). */
export function profileStyle(profileId: string): WateringStyle | undefined {
  return STYLES[profileId];
}

/** Profiles offered as "I don't know what it is" growth forms (REQ-PLANT-01c), in display order. */
export const GROWTH_FORMS = ['succulent_rosette', 'cactus', 'succulent_shade', 'tropical_foliage', 'fern_moist'] as const;
export type GrowthForm = (typeof GROWTH_FORMS)[number];
