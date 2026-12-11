import { space } from '@sedum/shared/theme';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, ChoiceChips, Screen, Text } from '@/components';
import { usePlantLabels } from '@/features/plants/ui/usePlantLabels';
import { markStillWet } from '@/services/actions';
import { useSnapshot } from '@/services/SnapshotProvider';

/** Optional sheet after "Water all" (REQ-WAT-09): fix the few that were still moist, without friction. */
export default function StillWetSheet() {
  const { t } = useTranslation(['watering', 'common']);
  const { events } = useLocalSearchParams<{ events?: string }>();
  const s = useSnapshot();
  const labels = usePlantLabels();
  const pairs = (events ?? '')
    .split(',')
    .map((x) => x.split(':') as [string, string])
    .filter(([p, e]) => p && e);
  const [picked, setPicked] = useState<string[]>([]);
  const byId = new Map(s.plants.map((p) => [p.id, p]));

  const done = () => {
    const eventIds = pairs.filter(([plantId]) => picked.includes(plantId)).map(([, eventId]) => eventId);
    if (eventIds.length > 0) markStillWet(eventIds);
    router.back();
  };

  return (
    <Screen>
      <View style={styles.block}>
        <Text variant="title" accessibilityRole="header">
          {t('watering:today.wetSheetTitle')}
        </Text>
        <Text color="inkMuted">{t('watering:today.wetSheetBody')}</Text>
        <ChoiceChips<string>
          label={t('watering:today.wetSheetTitle')}
          selected={picked}
          onSelect={(id) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))}
          choices={pairs.flatMap(([plantId]) => {
            const p = byId.get(plantId);
            return p ? [{ value: plantId, label: labels.name(p) }] : [];
          })}
        />
        <Button label={t('common:actions.done')} onPress={done} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ block: { gap: space.md } });
