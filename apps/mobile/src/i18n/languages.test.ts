import { resolveLanguage } from './languages';
import { resources } from './resources';

describe('resolveLanguage', () => {
  it('maps device locales to supported languages, English otherwise', () => {
    expect(resolveLanguage('es-CL')).toBe('es');
    expect(resolveLanguage('es-ES')).toBe('es');
    expect(resolveLanguage('pt-PT')).toBe('pt-BR');
    expect(resolveLanguage('pt-BR')).toBe('pt-BR');
    expect(resolveLanguage('en-US')).toBe('en');
    expect(resolveLanguage('fr-FR')).toBe('en');
    expect(resolveLanguage(null)).toBe('en');
  });

  it('has the localized tagline in every language (D-15)', () => {
    expect(resources.es.common.brand.tagline).toBe('Tu rutina verde');
    expect(resources.en.common.brand.tagline).toBe('Your green routine');
    expect(resources['pt-BR'].common.brand.tagline).toBe('Sua rotina verde');
  });
});
