import { daysBetween, friendlyMeasure, type FriendlyMeasure } from '@sedum/engine';
import { mlToFlOz } from '@sedum/shared/units';
/** Loose translate signature: these helpers serve several namespaces (keys are checked by i18n:check). */
export type Translate = (key: string, options?: Record<string, unknown>) => string;

const GLYPHS: readonly [number, string][] = [
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.5, '½'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
];

function fractionGlyph(f: number): string {
  if (f <= 0) return '';
  return GLYPHS.reduce((best, cur) => (Math.abs(cur[0] - f) < Math.abs(best[0] - f) ? cur : best))[1];
}

/** "1 ¾", "¾", "2": whole part plus a fraction glyph (REQ-I18N-02: digits stay locale-neutral). */
export function measureAmount(m: Pick<FriendlyMeasure, 'whole' | 'fraction'>): string {
  const glyph = fractionGlyph(m.fraction);
  if (m.whole === 0) return glyph || '0';
  return glyph ? `${m.whole} ${glyph}` : String(m.whole);
}

/** Plural count for the noun: a fraction below one reads as singular ("¾ vaso"). */
export function measureCount(m: Pick<FriendlyMeasure, 'whole' | 'fraction'>): number {
  return m.whole === 0 ? 1 : m.whole + (m.fraction > 0 ? 1 : 0);
}

/** Household measure text, or null when no measure fits within tolerance (then only ml is shown). */
export function measureText(t: Translate, ml: number): string | null {
  const m = friendlyMeasure(ml);
  if (!m) return null;
  return t(`watering:units.${m.unit}`, { count: measureCount(m), amount: measureAmount(m) });
}

/** "≈ 150 ml" or "≈ 5.1 fl oz" (REQ-SET-01). */
export function volumeText(t: Translate, ml: number, system: 'metric' | 'imperial', locale: string): string {
  if (system === 'imperial') {
    const value = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(mlToFlOz(ml));
    return t('watering:volume.floz', { value });
  }
  return t('watering:volume.ml', { value: new Intl.NumberFormat(locale).format(Math.round(ml)) });
}

/** "Hoy", "Mañana", "Ayer" or a localized weekday and day ("miércoles 9"). */
export function dayLabel(t: Translate, date: string, today: string, locale: string): string {
  const diff = daysBetween(today, date);
  if (diff === 0) return t('common:dates.today');
  if (diff === 1) return t('common:dates.tomorrow');
  if (diff === -1) return t('common:dates.yesterday');
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Length unit for pot captions: "10 cm" or "3.9 in". */
export function lengthText(cm: number, system: 'metric' | 'imperial', locale: string): string {
  if (system === 'imperial') return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(cm / 2.54)} in`;
  return `${new Intl.NumberFormat(locale).format(cm)} cm`;
}
