import { space } from '@sedum/shared/theme';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import { Banner, Button, Card, ChoiceChips, ListItem, PlantPhoto, PotGauge, ReminderBadge, Screen, SectionHeader, Text } from '@/components';
import { db } from '@/db/client';
import type { Db } from '@/data/db';
import { history, type WateringAmount } from '@/data/eventsRepo';
import { usePlantLabels } from '@/features/plants/ui/usePlantLabels';
import { localDateIn, localDateOfIso } from '@/features/time/domain/localDate';
import { addCoverPhoto, archive, snooze, water } from '@/services/actions';
import { pickPhoto } from '@/services/photos';
import { isGeneric, isSoakAndDrain } from '@/services/snapshot';
import { useSnapshot } from '@/services/SnapshotProvider';
import { useAppStore } from '@/state/appStore';

const AMOUNT_FACTOR: Record<WateringAmount, number> = { little: 0.5, normal: 1, lot: 1.5 };

/** Plant screen (SPECS 19.8, REQ-WAT-01/02/04/06/07): big photo, next date + why, dose, gauge, history. */
export default function PlantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation(['plants', 'watering', 'common']);
  const s = useSnapshot();
  const version = useAppStore((st) => st.version);
  const labels = usePlantLabels();
  const [amount, setAmount] = useState<WateringAmount>('normal');
  const [pickDate, setPickDate] = useState(false);
  const plant = s.plants.find((p) => p.id === id);
  const plan = plant ? s.plans.get(plant.id) : undefined;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- re-read history after each write
  const events = useMemo(() => (plant ? history(db as unknown as Db, plant.id, 20) : []), [plant, version]);

  if (!plant || !plan) return <Screen>{null}</Screen>;
  const name = labels.name(plant);
  const measure = labels.measure(plan.volumeMl);
  const volume = labels.volume(plan.volumeMl);
  const [firstReason] = plan.reasons;

  const register = (date?: string) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    water([{ plantId: plant.id, volumeMl: Math.round(plan.volumeMl * AMOUNT_FACTOR[amount]), amount }], date ? { date, timeZone: s.home.timeZone } : {});
  };

  const onDate = (e: DateTimePickerEvent, d?: Date) => {
    setPickDate(false);
    if (e.type === 'set' && d) register(localDateIn(d, s.home.timeZone));
  };

  const confirmArchive = () =>
    Alert.alert(t('plants:detail.archiveTitle'), t('plants:detail.archiveBody'), [
      { text: t('common:actions.cancel'), style: 'cancel' },
      {
        text: t('common:actions.archive'),
        style: 'destructive',
        onPress: () => {
          archive(plant.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: name }} />
      <PlantPhoto uri={labels.photo(plant, false)} variant="hero" label={t('common:a11y.photoOf', { name })} glyph={labels.glyph(plant)} />
      {!labels.photo(plant, false) ? (
        <Button
          kind="secondary"
          label={t('common:actions.takePhoto')}
          onPress={() =>
            void pickPhoto('camera').then(async (p) => {
              if (p && !(await addCoverPhoto(plant.id, p))) Alert.alert(t('common:state.photoError'));
            })
          }
        />
      ) : null}

      <Text variant="display" accessibilityRole="header">
        {name}
      </Text>
      {isGeneric(plant) ? <Text color="inkMuted">{t('plants:estimated')}</Text> : null}

      <Card>
        <ReminderBadge reminder={plan.reminder} />
        <Text variant="title">{t('plants:nextOn', { date: labels.day(plan.dueDate) })}</Text>
        {firstReason ? <Text color="inkMuted">{t(`watering:reason.${firstReason}`)}</Text> : null}
        {plan.reminder === 'CHECK' ? <Text variant="callout">{t('watering:checkHint')}</Text> : null}
        <PotGauge reserve={plan.reserve} />
      </Card>

      <Card>
        <Text variant="overline" color="inkMuted">
          {t('plants:detail.dose').toLocaleUpperCase()}
        </Text>
        <Text variant="title" tabular>
          {measure ?? volume}
        </Text>
        {measure ? (
          <Text color="inkMuted" tabular>
            {volume}
          </Text>
        ) : null}
        {isSoakAndDrain(plant) && plant.hasDrainage ? <Text variant="callout">{t('plants:detail.soakGuide', { volume })}</Text> : null}
      </Card>
      {!plant.hasDrainage ? <Banner body={t('plants:detail.noDrainage')} /> : null}

      <SectionHeader title={t('plants:detail.registerTitle')} />
      <ChoiceChips<WateringAmount>
        label={t('plants:detail.amount')}
        selected={amount}
        onSelect={setAmount}
        choices={(['little', 'normal', 'lot'] as const).map((a) => ({ value: a, label: t(`plants:amount.${a}`) }))}
      />
      <Button label={t('common:actions.watered')} onPress={() => register()} />
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button kind="secondary" label={t('plants:detail.otherDay')} onPress={() => setPickDate(true)} />
        </View>
      </View>
      {pickDate ? <DateTimePicker value={new Date()} mode="date" maximumDate={new Date()} onChange={onDate} /> : null}
      <Button kind="secondary" label={t('common:actions.postpone')} onPress={() => snooze(plant.id, 'postpone')} />
      <Button kind="secondary" label={t('common:actions.stillWet')} onPress={() => snooze(plant.id, 'still_wet')} />

      <SectionHeader title={t('plants:detail.history')} />
      {events.length === 0 ? <Text color="inkMuted">{t('plants:detail.historyEmpty')}</Text> : null}
      {events.map((e) => (
        <ListItem
          key={e.id}
          label={t(`plants:event.${e.kind as 'water' | 'skip' | 'check'}`)}
          value={[labels.day(localDateOfIso(e.at, s.home.timeZone) ?? s.today), e.volumeMl ? labels.volume(e.volumeMl) : null].filter(Boolean).join(' · ')}
        />
      ))}

      <Card>
        <Text variant="headline">{t('plants:detail.fineTuneTitle')}</Text>
        <Text color="inkMuted">{t('plants:detail.fineTuneBody')}</Text>
        <Button kind="secondary" label={t('common:actions.edit')} onPress={() => router.push(`/plant/edit/${plant.id}`)} />
      </Card>
      <Button kind="secondary" label={t('common:actions.archive')} onPress={confirmArchive} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  flex: { flex: 1 },
});
