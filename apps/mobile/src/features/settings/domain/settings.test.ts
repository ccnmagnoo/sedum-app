import { DEFAULT_SETTINGS, readSettings, resolveUnitSystem, serializeSetting } from './settings';

describe('settings', () => {
  it('uses defaults when nothing is stored', () => {
    expect(readSettings([])).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS.reminderTime).toBe('09:00');
    expect(DEFAULT_SETTINGS.quietHours).toEqual({ start: '22:00', end: '08:00' });
  });

  it('round-trips every setting', () => {
    const rows = [
      serializeSetting('unitSystem', 'imperial'),
      serializeSetting('language', 'pt-BR'),
      serializeSetting('reminderTime', '07:30'),
      serializeSetting('quietHours', { start: '23:00', end: '07:00' }),
      serializeSetting('routineWeekdays', [6, 2, 2]),
      serializeSetting('onboardingDone', true),
    ];
    expect(readSettings(rows)).toEqual({
      unitSystem: 'imperial',
      language: 'pt-BR',
      reminderTime: '07:30',
      quietHours: { start: '23:00', end: '07:00' },
      routineWeekdays: [2, 6],
      onboardingDone: true,
    });
  });

  it('falls back to defaults on corrupt rows instead of crashing', () => {
    const s = readSettings([
      { key: 'reminder_time', value: '25:99' },
      { key: 'routine_weekdays_json', value: '{nope' },
      { key: 'quiet_hours_json', value: '{"start":"x"}' },
      { key: 'language', value: 'fr' },
      { key: 'unknown', value: '1' },
    ]);
    expect(s).toEqual(DEFAULT_SETTINGS);
  });

  it('refuses invalid values on write and more than 4 routine days', () => {
    expect(() => serializeSetting('reminderTime', '9am')).toThrow();
    expect(() => serializeSetting('routineWeekdays', [0, 1, 2, 3, 4])).toThrow();
  });

  it('resolves auto units from the locale', () => {
    expect(resolveUnitSystem('auto', 'us')).toBe('imperial');
    expect(resolveUnitSystem('auto', 'metric')).toBe('metric');
    expect(resolveUnitSystem('auto', null)).toBe('metric');
    expect(resolveUnitSystem('metric', 'us')).toBe('metric');
  });
});
