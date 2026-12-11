import { SPECIES } from '@sedum/catalog';
import { commonName, displayName, searchSpecies } from './names';

describe('offline species search (REQ-ID-05)', () => {
  it('finds by common name in any language, ignoring accents and case', () => {
    expect(searchSpecies(SPECIES, 'echeveria', 'es').length).toBeGreaterThan(0);
    expect(searchSpecies(SPECIES, 'AVENCA', 'pt-BR').some((s) => s.id === 'adiantum_raddianum')).toBe(true);
    expect(searchSpecies(SPECIES, 'maidenhair', 'en').some((s) => s.id === 'adiantum_raddianum')).toBe(true);
    expect(searchSpecies(SPECIES, 'culantrillo', 'en')[0]?.id).toBe('adiantum_raddianum');
  });

  it('ignores queries shorter than 2 letters and caps the results', () => {
    expect(searchSpecies(SPECIES, 'a', 'es')).toEqual([]);
    expect(searchSpecies(SPECIES, 'ae', 'es', 3).length).toBeLessThanOrEqual(3);
  });

  it('names: own name > common name in the language > English > scientific', () => {
    const fern = SPECIES.find((s) => s.id === 'adiantum_raddianum');
    expect(fern).toBeDefined();
    if (!fern) return;
    expect(commonName(fern, 'pt-BR')).toBe('Avenca');
    expect(displayName('  Mi helecho ', fern, 'es')).toBe('Mi helecho');
    expect(displayName(null, fern, 'en')).toBe('Maidenhair fern');
    expect(displayName(null, undefined, 'en')).toBeNull();
    expect(commonName({ ...fern, common_names: { es: [], en: ['Fern'], pt: [] } }, 'es')).toBe('Fern');
  });
});
