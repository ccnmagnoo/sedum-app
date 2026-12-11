import { layout, space } from '@sedum/shared/theme';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, EmptyState, PlantPhoto, Screen, Text } from '@/components';
import type { PlantRecord } from '@/features/plants/domain/plant';
import { usePlantLabels } from '@/features/plants/ui/usePlantLabels';
import { useSnapshot } from '@/services/SnapshotProvider';
import { useTheme } from '@/theme/ThemeProvider';

/** "Mis plantas" (SPECS 2.2 #2): virtualized grid with photo, name and next date (REQ-NFR-08). */
export default function PlantsScreen() {
  const { t } = useTranslation(['plants', 'common']);
  const s = useSnapshot();
  const labels = usePlantLabels();
  const { colors } = useTheme();

  if (s.plants.length === 0) {
    return (
      <Screen>
        <EmptyState
          title={t('plants:empty.title')}
          body={t('plants:empty.body')}
          action={<Button label={t('common:actions.addPlant')} onPress={() => router.push('/add-plant')} />}
        />
      </Screen>
    );
  }

  const renderItem = ({ item }: { item: PlantRecord }) => {
    const plan = s.plans.get(item.id);
    const name = labels.name(item);
    const next = plan ? t('plants:nextOn', { date: labels.day(plan.dueDate) }) : '';
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${name}, ${next}`} onPress={() => router.push(`/plant/${item.id}`)} style={styles.cell}>
        <PlantPhoto uri={labels.photo(item)} variant="hero" label={name} glyph={labels.glyph(item)} />
        <Text variant="headline" numberOfLines={2}>
          {name}
        </Text>
        <Text variant="callout" color="inkMuted">
          {next}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      <FlashList
        data={s.plants}
        numColumns={2}
        keyExtractor={(p) => p.id}
        renderItem={renderItem}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.list}
        ListFooterComponent={
          <View style={styles.footer}>
            <Button label={t('common:actions.addPlant')} onPress={() => router.push('/add-plant')} />
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingHorizontal: layout.screenGutter - space.xs, paddingVertical: space.lg },
  cell: { flex: 1, margin: space.xs, gap: space.xxs },
  footer: { paddingHorizontal: space.xs, paddingVertical: space.lg },
});
