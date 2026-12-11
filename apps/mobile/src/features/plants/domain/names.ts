import type { Species } from '@sedum/catalog';

type Lang = 'es' | 'en' | 'pt-BR';

/** Common name in the active language, falling back to English, then the scientific name (REQ-I18N-03). */
export function commonName(species: Species, lang: Lang): string {
  const key = lang === 'pt-BR' ? 'pt' : lang;
  return species.common_names[key][0] ?? species.common_names.en[0] ?? species.scientific_name;
}

/** Name shown for a plant: its own name, else the species' common name, else null (UI shows the growth form). */
export function displayName(plantName: string | null, species: Species | undefined, lang: Lang): string | null {
  const own = plantName?.trim();
  if (own) return own;
  return species ? commonName(species, lang) : null;
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/**
 * Offline catalog search (REQ-ID-05): common names in every language, scientific name and synonyms, accent- and
 * case-insensitive. Prefix matches rank before substring matches.
 */
export function searchSpecies(catalog: readonly Species[], query: string, lang: Lang, limit = 20): Species[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const scored: { s: Species; score: number; name: string }[] = [];
  for (const s of catalog) {
    const names = [...s.common_names.es, ...s.common_names.en, ...s.common_names.pt, s.scientific_name, ...s.synonyms].map(fold);
    let score = 0;
    for (const n of names) {
      if (n.startsWith(q) || n.split(/\s+/).some((w) => w.startsWith(q))) score = Math.max(score, 2);
      else if (n.includes(q)) score = Math.max(score, 1);
    }
    if (score > 0) scored.push({ s, score, name: commonName(s, lang) });
  }
  return scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, limit).map((x) => x.s);
}
