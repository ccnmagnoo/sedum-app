export const SUPPORTED_LANGUAGES = ['es', 'en', 'pt-BR'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export const FALLBACK_LANGUAGE: Language = 'en';
export const NAMESPACES = ['common', 'plants', 'watering', 'paywall', 'settings'] as const;

/** Maps a device locale (BCP 47) to a supported language; anything else falls back to English (SPECS 11). */
export function resolveLanguage(languageTag: string | null | undefined): Language {
  const tag = (languageTag ?? '').toLowerCase();
  if (tag.startsWith('es')) return 'es';
  if (tag.startsWith('pt')) return 'pt-BR';
  return FALLBACK_LANGUAGE;
}
