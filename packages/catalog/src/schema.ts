import { z } from 'zod';

const name = z.string().trim().min(1);

const profileBase = z.object({
  kc: z.number().positive().max(2),
  p: z.number().gt(0).max(1),
  min_days: z.number().int().min(1),
  max_days: z.number().int().min(1).max(90),
  dormant_factor: z.number().gt(0).max(1),
  fill_eff: z.number().gt(0).max(2),
  tol_early: z.number().int().min(0).max(14),
  tol_late: z.number().int().min(0).max(14),
  prefer_late: z.boolean(),
  style: z.enum(['soak_and_drain', 'moderate', 'constant_moist']),
});
export const profileSchema = profileBase.refine((p) => p.min_days <= p.max_days, { message: 'min_days must be <= max_days' });
export type ProfileData = z.infer<typeof profileSchema>;

export const profilesFileSchema = z.record(z.string().regex(/^[a-z][a-z0-9_]*$/), profileSchema);

const overrideKeys = profileBase.omit({ style: true }).partial();

/** Species entry (SPECS 7.1). */
export const speciesSchema = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9_]*$/),
    scientific_name: name,
    synonyms: z.array(name).default([]),
    genus: name,
    family: name,
    growth_form: z.string().min(1),
    profile_id: z.string().min(1),
    overrides: overrideKeys.strict().optional(),
    common_names: z.object({
      es: z.array(name).default([]),
      en: z.array(name).min(1),
      pt: z.array(name).default([]),
    }),
    light_pref: z.enum(['low', 'medium', 'bright', 'direct']),
    review_status: z.enum(['draft', 'reviewed']),
    reviewed_by: z.string().min(1).nullable(),
    updated_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict()
  .refine((s) => s.scientific_name.startsWith(`${s.genus} `), { message: 'scientific_name must start with the genus' })
  .refine((s) => (s.review_status === 'reviewed') === (s.reviewed_by !== null), {
    message: 'reviewed species need reviewed_by, drafts must not have it',
  });
export type Species = z.infer<typeof speciesSchema>;
