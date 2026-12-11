import { z } from 'zod';
import { EngineInputError } from './errors';
import { LIGHT_F, MATERIAL_F, OUTDOOR_F, SIZE_F, STAGE, SUBSTRATE_AWC } from './params';

const keys = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

export const plantSchema = z
  .object({
    profile: z.string().min(1),
    potDiameterCm: z.number().min(2).max(120),
    potHeightCm: z.number().min(2).max(120),
    material: z.enum(keys(MATERIAL_F)).default('plastic'),
    substrate: z.enum(keys(SUBSTRATE_AWC)).default('standard_mix'),
    size: z.enum(keys(SIZE_F)).default('balanced'),
    stage: z.enum(keys(STAGE)).default('mature'),
    indoor: z.boolean().default(true),
    light: z.enum([...keys(LIGHT_F), ...keys(OUTDOOR_F)]).default('medium'),
    drainage: z.boolean().default(true),
    sip: z.boolean().default(false),
    /** Outdoor only: does rain reach the pot? Defaults to true outdoors. */
    rainExposed: z.boolean().optional(),
    calibration: z.number().min(0.5).max(2).default(1),
  })
  .superRefine((p, ctx) => {
    const valid = p.indoor ? p.light in LIGHT_F : p.light in OUTDOOR_F;
    if (!valid) ctx.addIssue({ code: 'custom', path: ['light'], message: `light "${p.light}" is not valid when indoor=${p.indoor}` });
  });

export type PlantInput = z.input<typeof plantSchema>;
export type Plant = z.output<typeof plantSchema>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');

export const daySchema = z
  .object({
    date: isoDate.optional(),
    doy: z.number().int().min(1).max(366).optional(),
    tmin: z.number().min(-60).max(60),
    tmax: z.number().min(-60).max(65),
    rainMm: z.number().min(0).max(1000).default(0),
    et0Mm: z.number().min(0).max(30).optional(),
    lat: z.number().min(-90).max(90),
  })
  .refine((d) => d.tmax >= d.tmin, { message: 'tmax must be >= tmin' })
  .refine((d) => d.date !== undefined || d.doy !== undefined, { message: 'date or doy is required' });

export type DayWeatherInput = z.input<typeof daySchema>;
export type DayWeather = z.output<typeof daySchema>;

export const routineSchema = z.array(z.number().int().min(0).max(6)).max(7);
export const isoDateSchema = isoDate;

export function parseOrThrow<S extends z.ZodType>(schema: S, value: unknown, what: string): z.output<S> {
  const r = schema.safeParse(value);
  if (!r.success) {
    throw new EngineInputError(
      `Invalid ${what}`,
      r.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
    );
  }
  return r.data;
}
