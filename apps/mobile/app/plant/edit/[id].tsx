import { space } from '@sedum/shared/theme';
import { POT_PRESETS, type PotPreset } from '@sedum/shared/units';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import { Button, ChoiceChips, Screen, Text, TextField } from '@/components';
import type { PlantPatch } from '@/data/plantsRepo';
import { INDOOR_LIGHTS, MATERIALS, OUTDOOR_LIGHTS, SIZES, STAGES, SUBSTRATES, type PlantRecord } from '@/features/plants/domain/plant';
import { usePlantLabels } from '@/features/plants/ui/usePlantLabels';
import { lengthText } from '@/features/watering/ui/format';
import { editPlant } from '@/services/actions';
import { spaceIconOf } from '@/features/spaces/domain/spaceIcon';
import { useSnapshot } from '@/services/SnapshotProvider';

const NO_SPACE = '__none__';
const POTS = Object.keys(POT_PRESETS) as PotPreset[];

function presetOf(p: PlantRecord): PotPreset | null {
  return POTS.find((k) => POT_PRESETS[k].diameterCm === p.potDiameterCm && POT_PRESETS[k].heightCm === p.potHeightCm) ?? null;
}

/** "Afina el cuidado" (REQ-ONB-02, REQ-PLANT-02/04): every detail, saved at once; the plan recalculates. */
export default function EditPlant() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation(['plants', 'common']);
  const s = useSnapshot();
  const labels = usePlantLabels();
  const plant = s.plants.find((p) => p.id === id);
  const [draft, setDraft] = useState<PlantRecord | undefined>(plant);
  if (!plant || !draft) return <Screen>{null}</Screen>;

  const set = (patch: Partial<PlantRecord>) => setDraft({ ...draft, ...patch });
  const yesNo = [
    { value: 'yes', label: t('plants:yesNo.yes') },
    { value: 'no', label: t('plants:yesNo.no') },
  ] as const;
  const lights = draft.indoor ? INDOOR_LIGHTS : OUTDOOR_LIGHTS;

  const save = () => {
    const patch: PlantPatch = {
      name: draft.name?.trim() || null,
      spaceId: draft.spaceId,
      stage: draft.stage,
      sizeClass: draft.sizeClass,
      potDiameterCm: draft.potDiameterCm,
      potHeightCm: draft.potHeightCm,
      potMaterial: draft.potMaterial,
      hasDrainage: draft.hasDrainage,
      substrate: draft.substrate,
      indoor: draft.indoor,
      light: draft.light,
      rainExposed: draft.indoor ? null : draft.rainExposed,
    };
    try {
      editPlant(plant.id, patch);
      router.back();
    } catch {
      // Invalid or failed write: nothing is lost, the form stays open (CLAUDE.md: never fail silently).
      Alert.alert(t('common:state.saveError'));
    }
  };

  return (
    <Screen>
      <Text color="inkMuted">{t('plants:detail.fineTuneBody')}</Text>
      <TextField label={t('plants:field.name')} value={draft.name ?? ''} onChangeText={(name) => set({ name })} placeholder={labels.name(plant)} />

      <View style={styles.block}>
        <Text variant="headline">{t('plants:field.space')}</Text>
        <ChoiceChips<string>
          label={t('plants:field.space')}
          selected={draft.spaceId ?? NO_SPACE}
          onSelect={(v) => set({ spaceId: v === NO_SPACE ? null : v })}
          choices={[...s.spaces.map((sp) => ({ value: sp.id, label: sp.name, glyph: spaceIconOf(sp) })), { value: NO_SPACE, label: t('common:state.noSpace') }]}
        />
      </View>

      <View style={styles.block}>
        <Text variant="headline">{t('plants:field.pot')}</Text>
        <ChoiceChips<PotPreset>
          label={t('plants:field.pot')}
          selected={presetOf(draft)}
          onSelect={(k) => set({ potDiameterCm: POT_PRESETS[k].diameterCm, potHeightCm: POT_PRESETS[k].heightCm })}
          choices={POTS.map((k) => ({
            value: k,
            label: k,
            hint: t('plants:add.potCaption', { diameter: lengthText(POT_PRESETS[k].diameterCm, labels.system, labels.lang), height: lengthText(POT_PRESETS[k].heightCm, labels.system, labels.lang) }),
          }))}
        />
      </View>

      <Field label={t('plants:field.material')}>
        <ChoiceChips label={t('plants:field.material')} selected={draft.potMaterial} onSelect={(potMaterial) => set({ potMaterial })} choices={MATERIALS.map((v) => ({ value: v, label: t(`plants:material.${v}`) }))} />
      </Field>
      <Field label={t('plants:field.drainage')}>
        <ChoiceChips label={t('plants:field.drainage')} selected={draft.hasDrainage ? 'yes' : 'no'} onSelect={(v) => set({ hasDrainage: v === 'yes' })} choices={yesNo} />
      </Field>
      <Field label={t('plants:field.substrate')}>
        <ChoiceChips label={t('plants:field.substrate')} selected={draft.substrate} onSelect={(substrate) => set({ substrate })} choices={SUBSTRATES.map((v) => ({ value: v, label: t(`plants:substrate.${v}`) }))} />
      </Field>
      <Field label={t('plants:field.stage')}>
        <ChoiceChips label={t('plants:field.stage')} selected={draft.stage} onSelect={(stage) => set({ stage })} choices={STAGES.map((v) => ({ value: v, label: t(`plants:stage.${v}`) }))} />
      </Field>
      <Field label={t('plants:field.size')}>
        <ChoiceChips label={t('plants:field.size')} selected={draft.sizeClass} onSelect={(sizeClass) => set({ sizeClass })} choices={SIZES.map((v) => ({ value: v, label: t(`plants:size.${v}`) }))} />
      </Field>
      <Field label={t('plants:field.place')}>
        <ChoiceChips
          label={t('plants:field.place')}
          selected={draft.indoor ? 'indoor' : 'outdoor'}
          onSelect={(v) => set({ indoor: v === 'indoor', light: v === 'indoor' ? 'medium' : 'part_sun' })}
          choices={(['indoor', 'outdoor'] as const).map((v) => ({ value: v, label: t(`plants:place.${v}`) }))}
        />
      </Field>
      <Field label={t('plants:field.light')}>
        <ChoiceChips label={t('plants:field.light')} selected={draft.light} onSelect={(light) => set({ light })} choices={lights.map((v) => ({ value: v, label: t(`plants:light.${v}`) }))} />
      </Field>
      {!draft.indoor ? (
        <Field label={t('plants:field.rain')}>
          <ChoiceChips label={t('plants:field.rain')} selected={draft.rainExposed === false ? 'no' : 'yes'} onSelect={(v) => set({ rainExposed: v === 'yes' })} choices={yesNo} />
        </Field>
      ) : null}

      <Button label={t('common:actions.save')} onPress={save} />
    </Screen>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.block}>
      <Text variant="headline">{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ block: { gap: space.xs } });
