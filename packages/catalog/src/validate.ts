import { profilesFileSchema, speciesSchema, type Species } from './schema';

export type ValidationResult = { errors: string[]; species: Species[] };

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Catalog validator (SPECS 7.1): zod schema, unique ids, existing profile_id, at least one English
 * common name, no duplicated synonyms, file name matching the id.
 */
export function validateCatalog(profilesRaw: unknown, files: readonly { file: string; data: unknown }[]): ValidationResult {
  const errors: string[] = [];
  const profilesParsed = profilesFileSchema.safeParse(profilesRaw);
  if (!profilesParsed.success) {
    errors.push(...profilesParsed.error.issues.map((i) => `profiles.json ${i.path.join('.')}: ${i.message}`));
  }
  const profileIds = new Set(Object.keys(profilesParsed.success ? profilesParsed.data : {}));

  const species: Species[] = [];
  const ids = new Map<string, string>();
  const names = new Map<string, string>(); // normalized scientific name or synonym -> species id
  for (const { file, data } of files) {
    const r = speciesSchema.safeParse(data);
    if (!r.success) {
      errors.push(...r.error.issues.map((i) => `${file} ${i.path.join('.') || '(root)'}: ${i.message}`));
      continue;
    }
    const s = r.data;
    if (file !== `${s.id.replace(/_/g, '-')}.json`) errors.push(`${file}: file name must be ${s.id.replace(/_/g, '-')}.json`);
    if (ids.has(s.id)) errors.push(`${file}: duplicated id "${s.id}" (also in ${ids.get(s.id)})`);
    ids.set(s.id, file);
    if (!profileIds.has(s.profile_id)) errors.push(`${file}: unknown profile_id "${s.profile_id}"`);
    if (!profileIds.has(s.growth_form)) errors.push(`${file}: unknown growth_form "${s.growth_form}"`);
    for (const n of [s.scientific_name, ...s.synonyms]) {
      const k = norm(n);
      const owner = names.get(k);
      if (owner !== undefined) errors.push(`${file}: name "${n}" duplicated (also in ${owner})`);
      names.set(k, s.id);
    }
    species.push(s);
  }
  return { errors, species };
}
