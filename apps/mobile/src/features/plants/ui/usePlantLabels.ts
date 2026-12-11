import { getLocales } from 'expo-localization';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Language } from '@/i18n/languages';
import { plantGlyph } from '@/features/plants/domain/glyph';
import { displayName } from '@/features/plants/domain/names';
import type { PlantRecord } from '@/features/plants/domain/plant';
import { resolveUnitSystem } from '@/features/settings/domain/settings';
import { dayLabel, measureText, volumeText, type Translate } from '@/features/watering/ui/format';
import { listImage } from '@/services/photos';
import { SPECIES_BY_ID } from '@/services/snapshot';
import { useSnapshot } from '@/services/SnapshotProvider';

/** Display helpers bound to the active language and unit system (no business logic). */
export function usePlantLabels() {
  const { t, i18n } = useTranslation(['plants', 'watering', 'common']);
  const s = useSnapshot();
  const lang = (i18n.language as Language) ?? 'en';
  const system = resolveUnitSystem(s.settings.unitSystem, getLocales()[0]?.measurementSystem);
  const tx = t as unknown as Translate;
  return useMemo(
    () => ({
      lang,
      system,
      name: (p: PlantRecord) =>
        displayName(p.name, p.speciesId ? SPECIES_BY_ID.get(p.speciesId) : undefined, lang) ?? t(`plants:growth.${p.profileId}` as 'plants:growth.cactus', { defaultValue: t('plants:untitled') }),
      photo: (p: PlantRecord, list = true) => {
        const path = s.covers.get(p.id) ?? null;
        return path && list ? listImage(path) : path;
      },
      glyph: (p: PlantRecord) => plantGlyph(p.speciesId ? SPECIES_BY_ID.get(p.speciesId)?.genus : null, p.profileId),
      volume: (ml: number) => volumeText(tx, ml, system, lang),
      measure: (ml: number) => measureText(tx, ml),
      day: (date: string) => dayLabel(tx, date, s.today, lang),
    }),
    [t, tx, lang, system, s.covers, s.today],
  );
}
