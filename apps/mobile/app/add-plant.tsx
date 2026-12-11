import { GROWTH_FORMS, SPECIES, type GrowthForm, type Species } from '@sedum/catalog';
import { addDays } from '@sedum/engine';
import { space } from '@sedum/shared/theme';
import { POT_PRESETS, type PotPreset } from '@sedum/shared/units';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Button, ChoiceChips, ListItem, PlantPhoto, Screen, Text, TextField } from '@/components';
import { commonName, searchSpecies } from '@/features/plants/domain/names';
import { usePlantLabels } from '@/features/plants/ui/usePlantLabels';
import { instantAtLocal } from '@/features/time/domain/localDate';
import { lengthText } from '@/features/watering/ui/format';
import { addPlant, spaces as spaceActions } from '@/services/actions';
import { pickPhoto, type PickedPhoto } from '@/services/photos';
import { plantGlyph } from '@/features/plants/domain/glyph';
import { spaceIconOf } from '@/features/spaces/domain/spaceIcon';
import { useSnapshot } from '@/services/SnapshotProvider';

type Step = 'photo' | 'species' | 'growth' | 'pot' | 'last' | 'space';
type LastChoice = 'today' | 'yesterday' | 'fewDays' | 'unknown';
const LAST_DAYS: Record<LastChoice, number | null> = { today: 0, yesterday: 1, fewDays: 3, unknown: null };
const POTS = Object.keys(POT_PRESETS) as PotPreset[];
const NO_SPACE = '__none__';

/**
 * Quick add (REQ-ONB-02, SPECS 19.8): photo → species (offline search or "I don't know") → pot → last watering →
 * space → done. Each choice advances; after the species it takes ≤ 5 taps. Everything else uses smart defaults.
 */
export default function AddPlant() {
  const { t } = useTranslation(['plants', 'common']);
  const s = useSnapshot();
  const labels = usePlantLabels();
  const [step, setStep] = useState<Step>('photo');
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [query, setQuery] = useState('');
  const [species, setSpecies] = useState<Species | null>(null);
  const [growth, setGrowth] = useState<GrowthForm | null>(null);
  const [pot, setPot] = useState<PotPreset | null>(null);
  const [last, setLast] = useState<LastChoice | null>(null);
  const [name, setName] = useState('');
  const [newSpace, setNewSpace] = useState('');
  const [saving, setSaving] = useState(false);
  const results = useMemo(() => searchSpecies(SPECIES, query, labels.lang), [query, labels.lang]);

  const take = async (source: 'camera' | 'library') => {
    const picked = await pickPhoto(source);
    if (picked) {
      setPhoto(picked);
      setStep('species');
    }
  };

  const finish = async (spaceChoice: string) => {
    if (saving || !pot || !last) return;
    setSaving(true);
    const spaceId = spaceChoice === NO_SPACE ? null : spaceChoice === 'new' ? spaceActions.create(newSpace) : spaceChoice;
    const days = LAST_DAYS[last];
    const lastWateredAt = days === null ? null : instantAtLocal(addDays(s.today, -days), 12 * 60, s.home.timeZone).toISOString();
    const { photoSaved } = await addPlant({
      speciesId: species?.id ?? null,
      profileId: species?.profile_id ?? growth ?? 'succulent_rosette',
      name: name.trim() || null,
      pot,
      spaceId,
      locationId: null,
      lastWateredAt,
      photo,
    });
    if (!photoSaved) Alert.alert(t('common:state.photoError'));
    router.back();
  };

  const header = (title: string) => (
    <Text variant="title" accessibilityRole="header">
      {title}
    </Text>
  );

  return (
    <Screen>
      {step === 'photo' && (
        <View style={styles.block}>
          {header(t('plants:add.photoTitle'))}
          <Text color="inkMuted">{t('plants:add.photoBody')}</Text>
          <Button label={t('common:actions.takePhoto')} onPress={() => void take('camera')} />
          <Button kind="secondary" label={t('common:actions.choosePhoto')} onPress={() => void take('library')} />
          <Button kind="secondary" label={t('common:actions.skip')} onPress={() => setStep('species')} />
        </View>
      )}

      {step === 'species' && (
        <View style={styles.block}>
          {photo ? <PlantPhoto uri={photo.uri} variant="hero" label={t('plants:add.photoTitle')} /> : null}
          {header(t('plants:add.speciesTitle'))}
          <TextField label={t('plants:add.searchPlaceholder')} value={query} onChangeText={setQuery} autoFocus={!photo} autoCorrect={false} returnKeyType="search" />
          {query.trim().length >= 2 && results.length === 0 ? <Text color="inkMuted">{t('plants:add.noResults')}</Text> : null}
          {results.map((sp) => (
            <ListItem
              key={sp.id}
              label={commonName(sp, labels.lang)}
              value={sp.scientific_name}
              glyph={plantGlyph(sp.genus, sp.profile_id)}
              onPress={() => {
                setSpecies(sp);
                setGrowth(null);
                setStep('pot');
              }}
            />
          ))}
          <Button kind="secondary" label={t('plants:add.unknown')} onPress={() => setStep('growth')} />
        </View>
      )}

      {step === 'growth' && (
        <View style={styles.block}>
          {header(t('plants:add.unknownTitle'))}
          <ChoiceChips<GrowthForm>
            label={t('plants:add.unknownTitle')}
            layoutKind="stack"
            selected={growth}
            onSelect={(g) => {
              setGrowth(g);
              setSpecies(null);
              setStep('pot');
            }}
            choices={GROWTH_FORMS.map((g) => ({ value: g, label: t(`plants:growth.${g}`), glyph: plantGlyph(null, g) }))}
          />
        </View>
      )}

      {step === 'pot' && (
        <View style={styles.block}>
          {header(t('plants:add.potTitle'))}
          <ChoiceChips<PotPreset>
            label={t('plants:add.potTitle')}
            selected={pot}
            onSelect={(p) => {
              setPot(p);
              setStep('last');
            }}
            choices={POTS.map((p) => ({
              value: p,
              label: p,
              hint: t('plants:add.potCaption', {
                diameter: lengthText(POT_PRESETS[p].diameterCm, labels.system, labels.lang),
                height: lengthText(POT_PRESETS[p].heightCm, labels.system, labels.lang),
              }),
            }))}
          />
        </View>
      )}

      {step === 'last' && (
        <View style={styles.block}>
          {header(t('plants:add.lastTitle'))}
          <ChoiceChips<LastChoice>
            label={t('plants:add.lastTitle')}
            layoutKind="stack"
            selected={last}
            onSelect={(l) => {
              setLast(l);
              setStep('space');
            }}
            choices={(Object.keys(LAST_DAYS) as LastChoice[]).map((l) => ({ value: l, label: t(`plants:last.${l}`) }))}
          />
        </View>
      )}

      {step === 'space' && (
        <View style={styles.block}>
          {header(t('plants:add.spaceTitle'))}
          <TextField label={t('plants:add.nameLabel')} value={name} onChangeText={setName} />
          <ChoiceChips<string>
            label={t('plants:add.spaceTitle')}
            selected={null}
            onSelect={(id) => void finish(id)}
            choices={[...s.spaces.map((sp) => ({ value: sp.id, label: sp.name, glyph: spaceIconOf(sp) })), { value: NO_SPACE, label: t('common:state.noSpace') }]}
          />
          <TextField label={t('plants:add.newSpace')} placeholder={t('plants:add.spaceName')} value={newSpace} onChangeText={setNewSpace} />
          <Button label={t('plants:add.finish')} disabled={saving} onPress={() => void finish(newSpace.trim() ? 'new' : NO_SPACE)} />
        </View>
      )}

      {step !== 'photo' && (
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.cancel}>
          <Text color="inkMuted">{t('common:actions.cancel')}</Text>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.md },
  cancel: { alignSelf: 'center', padding: space.md },
});
