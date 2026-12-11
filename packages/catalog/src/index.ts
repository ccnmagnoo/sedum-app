import { SPECIES_FILES } from './species.generated';
import { speciesSchema, type Species } from './schema';

export { PROFILES, toEngineProfile } from './profiles';
export { resolveProfileFor, type Resolution, type ResolutionLevel } from './resolve';
export { speciesSchema, profileSchema, profilesFileSchema, type Species, type ProfileData } from './schema';
export { validateCatalog } from './validate';
export { CLIMATE, CLIMATE_ZONES, climateFileSchema, climatologyDays, climatologyKey, type ClimateNormals, type ClimateZone, type ClimatologyQuery, type Hemisphere } from './climate';
export { profileStyle, GROWTH_FORMS, type GrowthForm, type WateringStyle } from './styles';

/** Bundled seed catalog, parsed once. Remote updates (SPECS 4.9) replace it atomically in the app. */
export const SPECIES: readonly Species[] = Object.values(SPECIES_FILES).map((s) => speciesSchema.parse(s));
