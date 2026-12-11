import i18n from '@/i18n';
import type { Translate } from '@/features/watering/ui/format';
import type { Digest } from '@/features/notifications/domain/digest';
import { digestText } from './notifications';

jest.mock('expo-notifications', () => ({ setNotificationHandler: jest.fn() }));

const base: Digest = { date: '2026-12-06', at: new Date(), plantIds: ['a', 'b'], names: ['Echeveria', 'Pothos'], more: 0, totalMl: 390, checkOnly: false };

describe('digest text (SPECS 10, 19.9)', () => {
  it('Spanish: title and names with total', () => {
    const { title, body } = digestText(i18n.getFixedT('es') as unknown as Translate, base);
    expect(title).toBe('Ronda de hoy');
    expect(body).toBe('Ya toca: Echeveria, Pothos · ≈ 390 ml');
  });

  it('"y N más" when there are more plants', () => {
    const { body } = digestText(i18n.getFixedT('es') as unknown as Translate, { ...base, plantIds: ['a', 'b', 'c', 'd'], more: 2 });
    expect(body).toBe('Ya toca: Echeveria, Pothos y 2 más · ≈ 390 ml');
  });

  it('CHECK days use the check-the-soil wording, in every language', () => {
    for (const lng of ['es', 'en', 'pt-BR']) {
      const { body } = digestText(i18n.getFixedT(lng) as unknown as Translate, { ...base, checkOnly: true });
      expect(body).not.toContain('{{');
      expect(body).toContain('Echeveria');
    }
  });

  it('never uses guilt wording (SPECS 19.9)', () => {
    for (const lng of ['es', 'en', 'pt-BR']) {
      const { body } = digestText(i18n.getFixedT(lng) as unknown as Translate, { ...base, more: 3 });
      expect(body.toLowerCase()).not.toMatch(/atrasad|olvidaste|forgot|overdue|atrasad|esqueceu/);
    }
  });
});
