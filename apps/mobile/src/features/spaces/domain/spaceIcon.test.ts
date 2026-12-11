import { spaceIconOf, suggestSpaceIcon } from './spaceIcon';

describe('space icons (REQ-PLANT-06)', () => {
  it('suggests from the name in es, en and pt-BR, ignoring accents and case', () => {
    expect(suggestSpaceIcon('Baño')).toBe('bathroom');
    expect(suggestSpaceIcon('banheiro')).toBe('bathroom');
    expect(suggestSpaceIcon('Living room')).toBe('living');
    expect(suggestSpaceIcon('Sala de estar')).toBe('living');
    expect(suggestSpaceIcon('BALCÓN')).toBe('balcony');
    expect(suggestSpaceIcon('Varanda')).toBe('balcony');
    expect(suggestSpaceIcon('Cocina')).toBe('kitchen');
    expect(suggestSpaceIcon('Ventana de la cocina')).toBe('kitchen');
    expect(suggestSpaceIcon('Terraza')).toBe('garden');
    expect(suggestSpaceIcon('Mi escritorio')).toBe('office');
  });

  it('falls back to a leaf for anything else', () => {
    expect(suggestSpaceIcon('Rincón de Tomás')).toBe('other');
    expect(suggestSpaceIcon('')).toBe('other');
  });

  it('a stored icon wins; unknown or missing values fall back to the suggestion', () => {
    expect(spaceIconOf({ name: 'Baño', icon: 'window' })).toBe('window');
    expect(spaceIconOf({ name: 'Baño', icon: null })).toBe('bathroom');
    expect(spaceIconOf({ name: 'Baño', icon: 'rocket' })).toBe('bathroom');
  });
});
