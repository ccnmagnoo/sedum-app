import i18n from '@/i18n';
import { dayLabel, lengthText, measureAmount, measureCount, measureText, volumeText, type Translate } from './format';

const t = (lng: string): Translate => i18n.getFixedT(lng) as unknown as Translate;

describe('dose and date formatting', () => {
  it('writes fractions with glyphs and a singular noun below one', () => {
    expect(measureAmount({ whole: 0, fraction: 0.75 })).toBe('¾');
    expect(measureAmount({ whole: 1, fraction: 0.5 })).toBe('1 ½');
    expect(measureAmount({ whole: 2, fraction: 0 })).toBe('2');
    expect(measureCount({ whole: 0, fraction: 0.75 })).toBe(1);
    expect(measureCount({ whole: 1, fraction: 0.5 })).toBe(2);
  });

  it('household measures in the three languages (REQ-I18N-02)', () => {
    for (const lng of ['es', 'en', 'pt-BR']) {
      const text = measureText(t(lng), 150);
      expect(text).toBeTruthy();
      expect(text).not.toContain('{{');
    }
    expect(measureText(t('es'), 150)).toMatch(/vaso|taza|tacita|cucharada/);
  });

  it('volume in ml or fl oz with locale digits', () => {
    expect(volumeText(t('es'), 1234, 'metric', 'es')).toBe('≈ 1234 ml');
    expect(volumeText(t('en'), 1234, 'metric', 'en')).toBe('≈ 1,234 ml');
    expect(volumeText(t('en'), 150, 'imperial', 'en')).toBe('≈ 5.1 fl oz');
    expect(volumeText(t('pt-BR'), 150, 'imperial', 'pt-BR')).toBe('≈ 5,1 fl oz');
  });

  it('relative days, then localized weekdays', () => {
    expect(dayLabel(t('es'), '2026-12-05', '2026-12-05', 'es')).toBe('Hoy');
    expect(dayLabel(t('en'), '2026-12-06', '2026-12-05', 'en')).toBe('Tomorrow');
    expect(dayLabel(t('pt-BR'), '2026-12-04', '2026-12-05', 'pt-BR')).toBe('Ontem');
    expect(dayLabel(t('es'), '2026-12-09', '2026-12-05', 'es')).toMatch(/miércoles/);
  });

  it('pot lengths in cm or inches', () => {
    expect(lengthText(10, 'metric', 'es')).toBe('10 cm');
    expect(lengthText(10, 'imperial', 'en')).toBe('3.9 in');
  });
});
