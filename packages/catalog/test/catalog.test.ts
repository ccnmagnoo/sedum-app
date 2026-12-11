import { DEFAULT_PROFILES, nextWatering } from '@sedum/engine';
import { describe, expect, it } from 'vitest';
import { PROFILES, SPECIES, resolveProfileFor, validateCatalog } from '../src';
import profilesJson from '../profiles.json';
import echeveria from '../species/echeveria-elegans.json';

describe('profiles', () => {
  it('match the engine defaults, which mirror the Python reference (golden rule 3)', () => {
    expect(PROFILES).toEqual(DEFAULT_PROFILES);
  });
  it('drive the engine like the defaults', () => {
    const days = Array.from({ length: 50 }, (_, i) => ({ tmin: 14, tmax: 28, lat: -33.45, doy: 16 + i }));
    const plant = { profile: 'cactus', potDiameterCm: 12, potHeightCm: 11, indoor: false, light: 'full_sun' as const };
    expect(nextWatering(plant, days, { profiles: PROFILES })).toEqual(nextWatering(plant, days));
  });
});

describe('seed catalog (SPECS 7.2)', () => {
  it('has >= 80 species and >= 50 succulents/cacti', () => {
    expect(SPECIES.length).toBeGreaterThanOrEqual(80);
    const succulents = SPECIES.filter((s) => ['succulent_rosette', 'succulent_shade', 'cactus'].includes(s.profile_id));
    expect(succulents.length).toBeGreaterThanOrEqual(50);
  });
  it('covers the genera named in the spec', () => {
    const genera = new Set(SPECIES.map((s) => s.genus));
    for (const g of ['Echeveria', 'Sedum', 'Haworthia', 'Aloe', 'Crassula', 'Graptopetalum', 'Kalanchoe', 'Sempervivum', 'Lithops', 'Opuntia', 'Echinopsis', 'Mammillaria']) {
      expect(genera, g).toContain(g);
    }
  });
  it('is all draft until a horticulturist reviews it (SPECS 7.4)', () => {
    expect(SPECIES.every((s) => s.review_status === 'draft' && s.reviewed_by === null)).toBe(true);
  });
});

describe('validator', () => {
  const ok = { file: 'echeveria-elegans.json', data: echeveria };
  it('accepts the seed entry', () => {
    expect(validateCatalog(profilesJson, [ok]).errors).toEqual([]);
  });
  it('rejects duplicates, unknown profiles, missing English names and bad file names', () => {
    const { errors } = validateCatalog(profilesJson, [
      ok,
      ok,
      { file: 'x.json', data: { ...echeveria, id: 'x', scientific_name: 'Echeveria x', synonyms: ['Echeveria albicans'] } },
      { file: 'y.json', data: { ...echeveria, id: 'y', scientific_name: 'Echeveria y', synonyms: [], profile_id: 'orchid' } },
      { file: 'z.json', data: { ...echeveria, id: 'z', common_names: { en: [] } } },
      { file: 'w.json', data: { ...echeveria, id: 'w', scientific_name: 'Echeveria w', synonyms: [], review_status: 'reviewed' } },
      { file: 'wrong-name.json', data: { ...echeveria, id: 'v', scientific_name: 'Echeveria v', synonyms: [] } },
    ]);
    expect(errors.join('\n')).toMatch(/duplicated id/);
    expect(errors.join('\n')).toMatch(/"Echeveria albicans" duplicated/);
    expect(errors.join('\n')).toMatch(/unknown profile_id "orchid"/);
    expect(errors.join('\n')).toMatch(/common_names\.en/);
    expect(errors.join('\n')).toMatch(/reviewed_by/);
    expect(errors.join('\n')).toMatch(/wrong-name\.json: file name must be v\.json/);
  });
  it('rejects a broken profiles file', () => {
    expect(validateCatalog({ cactus: { kc: -1 } }, []).errors.length).toBeGreaterThan(0);
  });
});

describe('profile resolution (SPECS 7.1)', () => {
  it('species, synonym, genus, family, growth form, then null', () => {
    expect(resolveProfileFor(SPECIES, { scientificName: 'Echeveria elegans' })).toMatchObject({ level: 'species', generic: false, profileId: 'succulent_rosette' });
    expect(resolveProfileFor(SPECIES, { scientificName: 'Sansevieria trifasciata' })).toMatchObject({ level: 'species', speciesId: 'dracaena_trifasciata' });
    expect(resolveProfileFor(SPECIES, { scientificName: 'Mammillaria spinosissima' })).toMatchObject({ level: 'genus', generic: true, profileId: 'cactus' });
    expect(resolveProfileFor(SPECIES, { scientificName: 'Rhipsalis baccifera', family: 'Araceae' })).toMatchObject({ level: 'family', profileId: 'tropical_foliage' });
    expect(resolveProfileFor(SPECIES, { scientificName: 'Unknownia rara', growthForm: 'fern_moist' })).toMatchObject({ level: 'growth_form', generic: true });
    expect(resolveProfileFor(SPECIES, { scientificName: 'Unknownia rara' })).toBeNull();
  });
});
