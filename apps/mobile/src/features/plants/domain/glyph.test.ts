import { GROWTH_FORMS, SPECIES } from '@sedum/catalog';
import { PLANT_GLYPH_KEYS } from '@/theme/glyphs';
import { plantGlyph } from './glyph';

describe('plant type glyphs (SPECS 19.6)', () => {
  it('every catalog species gets a real glyph, never the unknown sprout', () => {
    for (const sp of SPECIES) {
      const g = plantGlyph(sp.genus, sp.profile_id);
      expect(PLANT_GLYPH_KEYS).toContain(g);
      expect(g).not.toBe('sprout');
    }
  });

  it('shape beats watering profile for distinctive genera', () => {
    expect(plantGlyph('Aloe', 'succulent_rosette')).toBe('spiky');
    expect(plantGlyph('Echeveria', 'succulent_rosette')).toBe('rosette');
    expect(plantGlyph('Epipremnum', 'tropical_foliage')).toBe('trailing');
    expect(plantGlyph('Monstera', 'tropical_foliage')).toBe('foliage');
    expect(plantGlyph('Dracaena', 'succulent_shade')).toBe('sword');
    expect(plantGlyph('Nephrolepis', 'fern_moist')).toBe('fern');
  });

  it('"No sé qué es" growth forms each have their own glyph; unknown → sprout', () => {
    const glyphs = GROWTH_FORMS.map((g) => plantGlyph(null, g));
    expect(new Set(glyphs).size).toBe(GROWTH_FORMS.length);
    expect(plantGlyph(null, 'nope')).toBe('sprout');
    expect(plantGlyph(undefined, undefined)).toBe('sprout');
  });

  it('the catalog uses most of the glyph set (no dead drawings)', () => {
    const used = new Set(SPECIES.map((sp) => plantGlyph(sp.genus, sp.profile_id)));
    expect(PLANT_GLYPH_KEYS.filter((k) => k !== 'sprout' && !used.has(k))).toEqual([]);
  });
});
