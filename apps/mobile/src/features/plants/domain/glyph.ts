import type { PlantGlyph } from '@/theme/glyphs';

/** Genera whose silhouette differs from their watering profile's (aloe ≠ echeveria, pothos ≠ monstera). */
const BY_GENUS: Readonly<Record<string, PlantGlyph>> = {
  // Upright pointed leaves.
  Aloe: 'spiky',
  Aristaloe: 'spiky',
  Agave: 'spiky',
  Gasteria: 'spiky',
  Haworthia: 'spiky',
  Haworthiopsis: 'spiky',
  // Shrubby succulents with round leaves.
  Crassula: 'jade',
  Portulacaria: 'jade',
  Kalanchoe: 'jade',
  Cotyledon: 'jade',
  Pachyphytum: 'jade',
  Sedum: 'jade',
  Euphorbia: 'jade',
  Beaucarnea: 'sword',
  // Trailing and hanging.
  Ceropegia: 'trailing',
  Curio: 'trailing',
  Epipremnum: 'trailing',
  Hoya: 'trailing',
  Tradescantia: 'trailing',
  Schlumbergera: 'trailing',
  // Upright strap leaves.
  Dracaena: 'sword',
  Zamioculcas: 'sword',
  Chlorophytum: 'sword',
  // Prayer plants read as foliage even though they water like ferns.
  Maranta: 'foliage',
  Goeppertia: 'foliage',
};

const BY_PROFILE: Readonly<Record<string, PlantGlyph>> = {
  succulent_rosette: 'rosette',
  succulent_shade: 'spiky',
  cactus: 'cactus',
  tropical_foliage: 'foliage',
  fern_moist: 'fern',
};

/** Glyph for a plant: by genus when its shape is distinctive, else by profile; unknown → sprout. */
export function plantGlyph(genus: string | null | undefined, profileId: string | null | undefined): PlantGlyph {
  if (genus && BY_GENUS[genus]) return BY_GENUS[genus];
  if (profileId && BY_PROFILE[profileId]) return BY_PROFILE[profileId];
  return 'sprout';
}
