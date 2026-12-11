import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { APP_NAME } from '@sedum/shared/brand';
import { FALLBACK_LANGUAGE, NAMESPACES, resolveLanguage } from './languages';
import { resources } from './resources';

export function deviceLanguage() {
  return resolveLanguage(getLocales()[0]?.languageTag);
}

// eslint-disable-next-line import/no-named-as-default-member -- documented i18next init chain
void i18n.use(initReactI18next).init({
  resources,
  lng: deviceLanguage(),
  fallbackLng: FALLBACK_LANGUAGE,
  ns: [...NAMESPACES],
  defaultNS: 'common',
  // The brand name is never translated: it is injected into any string that needs it.
  interpolation: { escapeValue: false, defaultVariables: { appName: APP_NAME } },
  returnNull: false,
});

export default i18n;
