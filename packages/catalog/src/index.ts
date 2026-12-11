import { SPECIES_FILES } from './species.generated';
import { speciesSchema, type Species } from './schema';

export { PROFILES, toEngineProfile } from './profiles';
export { resolveProfileFor, type Resolution, type ResolutionLevel } from './resolve';
export { speciesSchema, profileSchema, profilesFileSchema, type Species, type ProfileData } from './schema';
export { validateCatalog } from './validate';

/** Bundled seed catalog, parsed once. Remote updates (SPECS 4.9) replace it atomically in the app. */
export const SPECIES: readonly Species[] = Object.values(SPECIES_FILES).map((s) => speciesSchema.parse(s));
