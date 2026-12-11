import { addDays, weekday } from '@sedum/engine';
import { layout, radius, space } from '@sedum/shared/theme';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { EmptyState, ListItem, Screen, SectionHeader, Text } from '@/components';
import { usePlantLabels } from '@/features/plants/ui/usePlantLabels';
import { groupByDay, projectPlant } from '@/features/watering/domain/projection';
import { isGeneric, SPECIES_BY_ID } from '@/services/snapshot';
import { useSnapshot } from '@/services/SnapshotProvider';
import { useTheme } from '@/theme/ThemeProvider';

const DAYS = 30;

/** Calendar (REQ-WAT-05, SPECS 19.8): 30 days with discreet drops; tapping a day shows plants and total. */
export default function CalendarScreen() {
  const { t } = useTranslation(['watering', 'common']);
  const s = useSnapshot();
  const labels = usePlantLabels();
  const { colors } = useTheme();
  const [selected, setSelected] = useState(s.today);

  const byDay = useMemo(() => {
    const items = s.plants.flatMap((p) => {
      const plan = s.plans.get(p.id);
      return plan ? projectPlant(p, p.speciesId ? SPECIES_BY_ID.get(p.speciesId) : undefined, plan, s.ctx, isGeneric(p), DAYS) : [];
    });
    return groupByDay(items);
  }, [s]);

  if (s.plants.length === 0) {
    return (
      <Screen>
        <EmptyState body={t('watering:calendar.empty')} />
      </Screen>
    );
  }

  // Weeks start on Monday (weekday() convention); leading blanks align the first day.
  const lead = weekday(s.today);
  const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: DAYS }, (_, i) => addDays(s.today, i))];
  const weekdayFmt = new Intl.DateTimeFormat(labels.lang, { weekday: 'narrow', timeZone: 'UTC' });
  const monday = Date.UTC(2024, 0, 1); // a Monday
  const heads = Array.from({ length: 7 }, (_, i) => weekdayFmt.format(new Date(monday + i * 86_400_000)));
  const day = byDay.get(selected);
  const byId = new Map(s.plants.map((p) => [p.id, p]));

  return (
    <Screen>
      <View style={styles.grid} accessibilityRole="list">
        {heads.map((h, i) => (
          <View key={`h${i}`} style={styles.cell} importantForAccessibility="no-hide-descendants">
            <Text variant="caption" color="inkMuted">
              {h}
            </Text>
          </View>
        ))}
        {cells.map((date, i) => {
          if (!date) return <View key={`b${i}`} style={styles.cell} />;
          const d = byDay.get(date);
          const on = date === selected;
          const label = [labels.day(date), d ? t('watering:calendar.dayTotal', { count: d.items.length, ml: Math.round(d.totalMl) }) : null].filter(Boolean).join(', ');
          return (
            <Pressable
              key={date}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: on }}
              onPress={() => setSelected(date)}
              style={[styles.cell, styles.day, on && { backgroundColor: colors.primarySoft }]}
            >
              <Text variant="callout" color={on ? 'primary' : 'ink'} tabular>
                {Number(date.slice(8))}
              </Text>
              <View style={[styles.drop, { backgroundColor: d ? colors.water : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>

      <SectionHeader title={labels.day(selected)} trailing={day ? t('watering:calendar.dayTotal', { count: day.items.length, ml: Math.round(day.totalMl) }) : undefined} />
      {!day ? <Text color="inkMuted">{t('watering:calendar.nothing')}</Text> : null}
      {day?.items.map((it) => {
        const p = byId.get(it.plantId);
        if (!p) return null;
        return (
          <ListItem
            key={`${it.plantId}-${it.date}`}
            label={labels.name(p)}
            value={[t(`watering:reminder.${it.reminder}`), labels.measure(it.volumeMl), labels.volume(it.volumeMl)].filter(Boolean).join(' · ')}
            onPress={() => router.push(`/plant/${p.id}`)}
          />
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', justifyContent: 'center', minHeight: layout.minTouchTarget },
  day: { borderRadius: radius.chip, gap: space.xxs },
  drop: { width: space.xs, height: space.xs, borderRadius: radius.pill },
});
