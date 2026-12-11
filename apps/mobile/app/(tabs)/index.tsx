import { friendlyMeasure } from '@sedum/engine';
import { space } from '@sedum/shared/theme';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Banner, Button, EmptyState, PlantRow, Screen, SectionHeader, Text } from '@/components';
import { usePlantLabels } from '@/features/plants/ui/usePlantLabels';
import { dayPart, localMinutesIn } from '@/features/time/domain/localDate';
import { water } from '@/services/actions';
import { notificationsGranted, requestNotifications } from '@/services/notifications';
import type { Space } from '@/data/spacesRepo';
import { spaceIconOf } from '@/features/spaces/domain/spaceIcon';
import { useSnapshot } from '@/services/SnapshotProvider';
import { useAppStore } from '@/state/appStore';

/** "Hoy" (SPECS 2.2 #1, 19.8): today's round by space, one-tap "Water all", next days. Never guilt (19.9). */
export default function TodayScreen() {
  const { t } = useTranslation(['watering', 'common', 'plants']);
  const s = useSnapshot();
  const now = useAppStore((st) => st.now);
  const labels = usePlantLabels();
  const [notifOff, setNotifOff] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void notificationsGranted().then((g) => setNotifOff(!g && s.plants.length > 0));
    }, [s.plants.length]),
  );

  const byId = new Map(s.plants.map((p) => [p.id, p]));
  const spaceById = new Map(s.spaces.map((sp) => [sp.id, sp]));
  const { summary, groups, upcoming } = s.round;
  const totalMeasure = summary.totalMl > 0 && friendlyMeasure(summary.totalMl, false) ? labels.measure(summary.totalMl) : null;

  const waterOne = (plantId: string, volumeMl: number) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    water([{ plantId, volumeMl }]);
  };

  const waterAll = () => {
    const items = groups.flatMap((g) => g.items);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const ids = water(items.map((i) => ({ plantId: i.plantId, volumeMl: i.plan.volumeMl })));
    const events = [...ids.entries()].map(([plantId, eventId]) => `${plantId}:${eventId}`).join(',');
    router.push({ pathname: '/still-wet', params: { events } });
  };

  return (
    <Screen>
      <Text variant="display" accessibilityRole="header">
        {t(`common:greeting.${dayPart(localMinutesIn(now, s.home.timeZone))}`)}
      </Text>

      {notifOff ? <Banner body={t('common:state.notificationsOff')} action={{ label: t('common:actions.turnOn'), onPress: () => void requestNotifications().then((g) => setNotifOff(!g)) }} /> : null}

      {s.plants.length === 0 ? (
        <EmptyState
          title={t('plants:empty.title')}
          body={t('plants:empty.body')}
          action={<Button label={t('common:actions.addPlant')} onPress={() => router.push('/add-plant')} />}
        />
      ) : summary.plants === 0 ? (
        <EmptyState body={t('watering:today.empty')} />
      ) : (
        <View style={styles.summary} accessible accessibilityRole="summary">
          <Text variant="headline" tabular>
            {t('watering:today.round', { count: summary.plants, ml: summary.totalMl })}
          </Text>
          <Text color="inkMuted" tabular>
            {[t('watering:today.minutes', { count: summary.minutes }), totalMeasure ? t('watering:today.totalMeasure', { measure: totalMeasure }) : null].filter(Boolean).join(' · ')}
          </Text>
        </View>
      )}

      {groups.map((g) => (
        <View key={g.spaceId ?? 'none'} style={styles.group}>
          <SectionHeader
            title={g.spaceId ? (spaceById.get(g.spaceId)?.name ?? '') : t('common:state.noSpace')}
            glyph={g.spaceId && spaceById.get(g.spaceId) ? spaceIconOf(spaceById.get(g.spaceId) as Space) : undefined}
          />
          {g.items.map(({ plan, plantId, waiting }) => {
            const p = byId.get(plantId);
            if (!p) return null;
            const name = labels.name(p);
            const measure = labels.measure(plan.volumeMl);
            const volume = labels.volume(plan.volumeMl);
            const what = t(`watering:reminder.${plan.reminder}`);
            return (
              <PlantRow
                key={plantId}
                name={name}
                photo={labels.photo(p)}
                glyph={labels.glyph(p)}
                primary={[measure, volume].filter(Boolean).join(' · ')}
                secondary={waiting ? t('watering:today.waiting') : plan.reminder === 'CHECK' ? t('watering:checkHint') : undefined}
                accessibilityLabel={t('common:a11y.plantRow', { name, when: what, ml: plan.volumeMl, measure: measure ?? '' })}
                onOpen={() => router.push(`/plant/${plantId}`)}
                action={{ label: t('common:actions.watered'), doneLabel: '✓', onPress: () => waterOne(plantId, plan.volumeMl) }}
              />
            );
          })}
        </View>
      ))}

      {upcoming.length > 0 ? (
        <View style={styles.group}>
          <SectionHeader title={t('watering:today.upcoming')} />
          <Text color="inkMuted">{upcoming.map((d) => t('watering:today.upcomingDay', { day: labels.day(d.date), count: d.plants })).join('  ·  ')}</Text>
        </View>
      ) : null}

      {summary.plants > 1 ? <Button label={t('common:actions.waterAll')} onPress={waterAll} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { gap: space.xxs },
  group: { gap: space.sm },
});
