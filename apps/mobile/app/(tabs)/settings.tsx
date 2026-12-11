import { CLIMATE_ZONES, type ClimateZone, type Hemisphere } from '@sedum/catalog';
import { APP_NAME } from '@sedum/shared/brand';
import { space } from '@sedum/shared/theme';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, ChoiceChips, ListItem, Screen, SectionHeader, Text } from '@/components';
import { LANGUAGE_CHOICES, type LanguageChoice, type Settings } from '@/features/settings/domain/settings';
import { parseClock } from '@/features/time/domain/localDate';
import { setHome, setSetting } from '@/services/actions';
import { useSnapshot } from '@/services/SnapshotProvider';

type ClockKey = 'reminderTime' | 'quietStart' | 'quietEnd';
const pad = (n: number) => String(n).padStart(2, '0');
const MAX_ROUTINE_DAYS = 4;

/** Settings (SPECS 2.2 #6): language, units, routine, reminder and quiet hours, spaces, climate, about. */
export default function SettingsScreen() {
  const { t, i18n } = useTranslation(['settings', 'common']);
  const s = useSnapshot();
  const [editing, setEditing] = useState<ClockKey | null>(null);
  const weekdayFmt = new Intl.DateTimeFormat(i18n.language, { weekday: 'short', timeZone: 'UTC' });
  const monday = Date.UTC(2024, 0, 1);
  const clockOf: Record<ClockKey, string> = { reminderTime: s.settings.reminderTime, quietStart: s.settings.quietHours.start, quietEnd: s.settings.quietHours.end };

  const toggleDay = (d: string) => {
    const day = Number(d);
    const cur = s.settings.routineWeekdays;
    const next = cur.includes(day) ? cur.filter((x) => x !== day) : cur.length < MAX_ROUTINE_DAYS ? [...cur, day] : cur;
    setSetting('routineWeekdays', next);
  };

  const onClock = (e: DateTimePickerEvent, date?: Date) => {
    const key = editing;
    setEditing(null);
    if (e.type !== 'set' || !date || !key) return;
    const value = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    if (key === 'reminderTime') setSetting('reminderTime', value);
    else setSetting('quietHours', { ...s.settings.quietHours, [key === 'quietStart' ? 'start' : 'end']: value });
  };

  const pickerValue = (() => {
    const m = parseClock(editing ? clockOf[editing] : '09:00');
    const d = new Date();
    d.setHours(Math.floor(m / 60), m % 60, 0, 0);
    return d;
  })();

  return (
    <Screen>
      <SectionHeader title={t('settings:language')} />
      <ChoiceChips<LanguageChoice>
        label={t('settings:language')}
        selected={s.settings.language}
        onSelect={(v) => setSetting('language', v)}
        choices={LANGUAGE_CHOICES.map((v) => ({ value: v, label: v === 'system' ? t('settings:languageSystem') : t(`settings:languages.${v}`) }))}
      />

      <SectionHeader title={t('settings:units.title')} />
      <ChoiceChips<Settings['unitSystem']>
        label={t('settings:units.title')}
        selected={s.settings.unitSystem}
        onSelect={(v) => setSetting('unitSystem', v)}
        choices={(['auto', 'metric', 'imperial'] as const).map((v) => ({ value: v, label: t(`settings:units.${v}`) }))}
      />

      <SectionHeader title={t('settings:routine.title')} />
      <Text color="inkMuted">{t('settings:routine.body')}</Text>
      <ChoiceChips<string>
        label={t('settings:routine.title')}
        selected={s.settings.routineWeekdays.map(String)}
        onSelect={toggleDay}
        choices={Array.from({ length: 7 }, (_, i) => ({ value: String(i), label: weekdayFmt.format(new Date(monday + i * 86_400_000)) }))}
      />
      {s.settings.routineWeekdays.length === 0 ? <Text variant="callout" color="inkMuted">{t('settings:routine.none')}</Text> : null}

      <SectionHeader title={t('settings:reminder.title')} />
      <ListItem label={t('settings:reminder.time')} value={s.settings.reminderTime} onPress={() => setEditing('reminderTime')} />
      <ListItem label={t('settings:reminder.quietStart')} value={s.settings.quietHours.start} onPress={() => setEditing('quietStart')} />
      <ListItem label={t('settings:reminder.quietEnd')} value={s.settings.quietHours.end} onPress={() => setEditing('quietEnd')} />
      {editing ? <DateTimePicker value={pickerValue} mode="time" onChange={onClock} /> : null}

      <SectionHeader title={t('settings:spaces.title')} />
      <ListItem label={t('settings:spaces.title')} value={s.spaces.map((sp) => sp.name).join(', ') || t('settings:spaces.empty')} onPress={() => router.push('/spaces')} />

      <SectionHeader title={t('settings:climate.title')} />
      <ChoiceChips<ClimateZone>
        label={t('settings:climate.title')}
        selected={s.home.zone}
        onSelect={(zone) => setHome({ ...s.home, zone })}
        choices={CLIMATE_ZONES.map((z) => ({ value: z, label: t(`common:climate.${z}`) }))}
      />
      <ChoiceChips<Hemisphere>
        label={t('common:onboarding.hemisphereTitle')}
        selected={s.home.hemisphere}
        onSelect={(hemisphere) => setHome({ ...s.home, hemisphere })}
        choices={[
          { value: 'N', label: t('common:climate.north') },
          { value: 'S', label: t('common:climate.south') },
        ]}
      />

      <Card>
        <Text variant="overline" color="inkMuted">
          {t('settings:about').toLocaleUpperCase()}
        </Text>
        <Text variant="title">{APP_NAME}</Text>
        <Text color="inkMuted">{t('common:brand.tagline')}</Text>
        <Text variant="callout" color="inkMuted">
          {t('settings:version', { value: Constants.expoConfig?.version ?? '' })}
        </Text>
        <Text variant="callout">{t('settings:disclaimer')}</Text>
      </Card>
      <View style={styles.gap} />
      {__DEV__ ? <Button kind="secondary" label={t('settings:devGallery')} onPress={() => router.push('/dev/gallery')} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ gap: { height: space.md } });
