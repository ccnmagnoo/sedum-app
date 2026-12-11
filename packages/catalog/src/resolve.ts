import type { Species } from './schema';

export type ResolutionLevel = 'species' | 'genus' | 'family' | 'growth_form';
export type Resolution = { profileId: string; level: ResolutionLevel; generic: boolean; speciesId?: string };

function dominant(values: readonly string[]): string | undefined {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  // Highest count wins; ties resolved alphabetically for determinism.
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Profile resolution (SPECS 7.1): exact species (or synonym) -> genus (dominant profile) -> family ->
 * growth form chosen by the user. Every fallback is marked generic (reason GENERIC_PROFILE).
 * Returns null when nothing matches and the user has not chosen a growth form: the UI must ask.
 */
export function resolveProfileFor(
  catalog: readonly Species[],
  query: { scientificName?: string; genus?: string; family?: string; growthForm?: string },
): Resolution | null {
  if (query.scientificName) {
    const q = norm(query.scientificName);
    const hit = catalog.find((s) => norm(s.scientific_name) === q || s.synonyms.some((y) => norm(y) === q));
    if (hit) return { profileId: hit.profile_id, level: 'species', generic: false, speciesId: hit.id };
  }
  const genus = query.genus ?? query.scientificName?.trim().split(/\s+/)[0];
  if (genus) {
    const p = dominant(catalog.filter((s) => norm(s.genus) === norm(genus)).map((s) => s.profile_id));
    if (p) return { profileId: p, level: 'genus', generic: true };
  }
  if (query.family) {
    const p = dominant(catalog.filter((s) => norm(s.family) === norm(query.family as string)).map((s) => s.profile_id));
    if (p) return { profileId: p, level: 'family', generic: true };
  }
  if (query.growthForm) return { profileId: query.growthForm, level: 'growth_form', generic: true };
  return null;
}
