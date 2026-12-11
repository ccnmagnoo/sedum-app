import { space } from '@sedum/shared/theme';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, ChoiceChips, Screen, Text } from '@/components';
import { usePlantLabels } from '@/features/plants/ui/usePlantLabels';
import { snooze, water } from '@/services/actions';
import { useSnapshot } from '@/services/SnapshotProvider';

type Mode = 'water' | 'still_wet' | 'postpone';
const isMode = (m: unknown): m is Mode => m === 'water' || m === 'still_wet' || m === 'postpone';

/**
 * Quick sheet opened by a notification action (SPECS 10, M2): the plants of that digest, all preselected; one tap to
 * confirm. Handling actions fully in the background is a later improvement.
 */
export default function QuickSheet() {
  const { t } = useTranslation(['common', 'watering']);
  const params = useLocalSearchParams<{ mode?: string; ids?: string }>();
  const s = useSnapshot();
  const labels = usePlantLabels();
  const mode: Mode = isMode(params.mode) ? params.mode : 'water';
  const ids = (params.ids ?? '').split(',').filter((id) => s.plants.some((p) => p.id === id));
  const [picked, setPicked] = useState<string[]>(ids);
  const title = mode === 'water' ? t('common:actions.watered') : mode === 'still_wet' ? t('common:actions.stillWet') : t('common:actions.postpone');

  const confirm = () => {
    if (mode === 'water') water(picked.map((plantId) => ({ plantId, volumeMl: s.plans.get(plantId)?.volumeMl ?? null })), { source: 'notification' });
    else for (const id of picked) snooze(id, mode === 'postpone' ? 'postpone' : 'still_wet', 'notification');
    router.back();
  };

  return (
    <Screen>
      <View style={styles.block}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        <ChoiceChips<string>
          label={title}
          selected={picked}
          onSelect={(id) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))}
          choices={ids.flatMap((id) => {
            const p = s.plants.find((x) => x.id === id);
            return p ? [{ value: id, label: labels.name(p) }] : [];
          })}
        />
        <Button label={t('common:actions.done')} disabled={picked.length === 0} onPress={confirm} />
        <Button kind="secondary" label={t('common:actions.cancel')} onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ block: { gap: space.md } });
