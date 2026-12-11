import enCommon from './locales/en/common.json';
import enPaywall from './locales/en/paywall.json';
import enPlants from './locales/en/plants.json';
import enSettings from './locales/en/settings.json';
import enWatering from './locales/en/watering.json';
import esCommon from './locales/es/common.json';
import esPaywall from './locales/es/paywall.json';
import esPlants from './locales/es/plants.json';
import esSettings from './locales/es/settings.json';
import esWatering from './locales/es/watering.json';
import ptCommon from './locales/pt-BR/common.json';
import ptPaywall from './locales/pt-BR/paywall.json';
import ptPlants from './locales/pt-BR/plants.json';
import ptSettings from './locales/pt-BR/settings.json';
import ptWatering from './locales/pt-BR/watering.json';

export const resources = {
  es: { common: esCommon, plants: esPlants, watering: esWatering, paywall: esPaywall, settings: esSettings },
  en: { common: enCommon, plants: enPlants, watering: enWatering, paywall: enPaywall, settings: enSettings },
  'pt-BR': { common: ptCommon, plants: ptPlants, watering: ptWatering, paywall: ptPaywall, settings: ptSettings },
} as const;
