import { z } from 'zod';
import { parseClock } from '@/features/time/domain/localDate';

/** Key/value settings (SPECS 5 `settings`). Every value is validated at this boundary; bad rows fall back to defaults. */

const clock = z.string().refine((s) => {
  try {
    parseClock(s);
    return true;
  } catch {
    return false;
  }
}, 'expected HH:mm');

export const quietHoursSchema = z.object({ start: clock, end: clock });
export type QuietHours = z.infer<typeof quietHoursSchema>;

/** 1–4 preferred weekdays (Monday = 0 … Sunday = 6), REQ-WAT-08. Empty = no routine. */
export const routineSchema = z
  .array(z.number().int().min(0).max(6))
  .max(4)
  .transform((d) => [...new Set(d)].sort((a, b) => a - b));

export const LANGUAGE_CHOICES = ['system', 'es', 'en', 'pt-BR'] as const;
export type LanguageChoice = (typeof LANGUAGE_CHOICES)[number];

export type Settings = {
  unitSystem: 'metric' | 'imperial' | 'auto';
  language: LanguageChoice;
  reminderTime: string;
  quietHours: QuietHours;
  routineWeekdays: number[];
  onboardingDone: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  unitSystem: 'auto',
  language: 'system',
  reminderTime: '09:00', // REQ-SET-02
  quietHours: { start: '22:00', end: '08:00' }, // SPECS 10
  routineWeekdays: [],
  onboardingDone: false,
};

/** Storage keys (SPECS 5 names them; `onboarding_done` is new and additive). */
export const SETTING_KEYS = {
  unitSystem: 'unit_system',
  language: 'language',
  reminderTime: 'reminder_time',
  quietHours: 'quiet_hours_json',
  routineWeekdays: 'routine_weekdays_json',
  onboardingDone: 'onboarding_done',
} as const satisfies Record<keyof Settings, string>;

function json(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

const parsers: { [K in keyof Settings]: (raw: string) => Settings[K] | undefined } = {
  unitSystem: (r) => z.enum(['metric', 'imperial', 'auto']).safeParse(r).data,
  language: (r) => z.enum(LANGUAGE_CHOICES).safeParse(r).data,
  reminderTime: (r) => clock.safeParse(r).data,
  quietHours: (r) => quietHoursSchema.safeParse(json(r)).data,
  routineWeekdays: (r) => routineSchema.safeParse(json(r)).data,
  onboardingDone: (r) => (r === '1' ? true : r === '0' ? false : undefined),
};

const serializers: { [K in keyof Settings]: (v: Settings[K]) => string } = {
  unitSystem: (v) => v,
  language: (v) => v,
  reminderTime: (v) => clock.parse(v),
  quietHours: (v) => JSON.stringify(quietHoursSchema.parse(v)),
  routineWeekdays: (v) => JSON.stringify(routineSchema.parse(v)),
  onboardingDone: (v) => (v ? '1' : '0'),
};

/** Rows → typed settings. Unknown keys are ignored; invalid values use the default. */
export function readSettings(rows: readonly { key: string; value: string | null }[]): Settings {
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const out = { ...DEFAULT_SETTINGS };
  for (const k of Object.keys(SETTING_KEYS) as (keyof Settings)[]) {
    const raw = byKey.get(SETTING_KEYS[k]);
    if (raw == null) continue;
    const parsed = parsers[k](raw);
    if (parsed !== undefined) (out as Record<keyof Settings, unknown>)[k] = parsed;
  }
  return out;
}

/** Typed value → row. Throws on invalid values: callers pass UI-validated input. */
export function serializeSetting<K extends keyof Settings>(key: K, value: Settings[K]): { key: string; value: string } {
  return { key: SETTING_KEYS[key], value: serializers[key](value) };
}

/** Effective unit system: "auto" follows the locale's measurement system (REQ-SET-01). */
export function resolveUnitSystem(choice: Settings['unitSystem'], localeMeasurementSystem: string | null | undefined): 'metric' | 'imperial' {
  if (choice !== 'auto') return choice;
  return localeMeasurementSystem === 'us' ? 'imperial' : 'metric';
}
