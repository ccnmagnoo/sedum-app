import { space } from '@sedum/shared/theme';
import type { ColorScheme } from '@sedum/shared/theme';
import { REASON_CODES, reserveFraction, reserveLevel, roundSummary } from '@sedum/engine';
import { Redirect } from 'expo-router';
import { useMemo } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Banner, Button, Card, ChoiceChips, EmptyState, Glyph, ListItem, Logo, PlantPhoto, PlantRow, PotGauge, ReminderBadge, Screen, SectionHeader, Text, TextField } from '@/components';
import { PLANT_GLYPH_KEYS, SPACE_GLYPH_KEYS } from '@/theme/glyphs';
import { measureText, volumeText, type Translate } from '@/features/watering/ui/format';
import i18n from '@/i18n';
import { SUPPORTED_LANGUAGES, type Language } from '@/i18n/languages';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

const SCHEMES: ColorScheme[] = ['light', 'dark'];
const FONT_SCALES = [1, 1.5, 2];

/** Every component used in a screen, in light/dark × 3 font scales × 3 languages (REQ-UX-08). Dev builds only. */
function Specimen() {
  const { t, i18n: inst } = useTranslation(['common', 'watering', 'plants', 'settings']);
  const tx = t as unknown as Translate;
  const { colors } = useTheme();
  const measure = measureText(tx, 150);
  const volume = volumeText(tx, 150, 'metric', inst.language);
  const round = roundSummary([68, 230, 90]);
  const single = roundSummary([68]);
  const level = reserveLevel(reserveFraction(3.6, 7.2));
  return (
    <View style={[styles.specimen, { backgroundColor: colors.bg }]}>
      <Text variant="title">{t('common:brand.tagline')}</Text>
      <Card>
        <Text variant="headline">{t('common:gallery.sampleCard')}</Text>
        <Text color="inkMuted">{t('common:gallery.sampleBody')}</Text>
        <Text tabular>{[measure, volume].filter(Boolean).join(' · ')}</Text>
        <Text tabular>{[measureText(tx, 25), measureText(tx, 400)].filter(Boolean).join(' · ')}</Text>
        <ReminderBadge reminder="WATER" />
        <ReminderBadge reminder="CHECK" />
        <Text variant="caption" color="inkMuted">
          {t(`watering:reason.${REASON_CODES[4]}`)}
        </Text>
      </Card>
      <Text variant="headline" tabular>
        {t('watering:today.round', { count: round.plants, ml: round.totalMl })}
      </Text>
      <Text color="inkMuted" tabular>
        {t('watering:today.minutes', { count: round.minutes })}
      </Text>
      <Text tabular>{t('watering:today.round', { count: single.plants, ml: single.totalMl })}</Text>
      <Text>{t(`watering:reserve.${level}`)}</Text>
      <Text variant="callout">{t('watering:checkHint')}</Text>
      <SectionHeader title={t('watering:today.upcoming')} trailing={t('watering:calendar.dayTotal', { count: 2, ml: 180 })} />
      <PlantRow
        name={t('common:gallery.sampleCard')}
        photo={null}
        primary={[measure, volume].filter(Boolean).join(' · ')}
        secondary={t('watering:today.waiting')}
        accessibilityLabel={t('common:gallery.sampleCard')}
        onOpen={() => undefined}
        action={{ label: t('common:actions.watered'), doneLabel: '✓', onPress: () => undefined }}
      />
      <PlantPhoto uri={null} variant="hero" label={t('common:gallery.sampleCard')} />
      <PotGauge reserve={0.9} />
      <PotGauge reserve={0.5} />
      <PotGauge reserve={0.1} />
      <ChoiceChips
        label={t('plants:field.material')}
        selected="terracotta"
        onSelect={() => undefined}
        choices={(['plastic', 'terracotta', 'glazed'] as const).map((v) => ({ value: v, label: t(`plants:material.${v}`) }))}
      />
      <ChoiceChips
        label={t('common:onboarding.climateTitle')}
        layoutKind="stack"
        selected="mediterranean"
        onSelect={() => undefined}
        choices={(['tropical', 'mediterranean'] as const).map((z) => ({ value: z, label: t(`common:climate.${z}`), hint: t(`common:climate.${z}Hint`) }))}
      />
      <ListItem label={t('plants:field.pot')} value="M" onPress={() => undefined} />
      <TextField label={t('plants:add.nameLabel')} placeholder={t('plants:add.searchPlaceholder')} />
      <Banner body={t('common:state.notificationsOff')} action={{ label: t('common:actions.turnOn'), onPress: () => undefined }} />
      <Logo withName />
      <SectionHeader title={t('settings:spaces.title')} glyph="balcony" />
      <View style={styles.glyphs}>
        {SPACE_GLYPH_KEYS.map((k) => (
          <Glyph key={k} name={k} scale={1.4} />
        ))}
      </View>
      <View style={styles.glyphs}>
        {PLANT_GLYPH_KEYS.map((k) => (
          <Glyph key={k} name={k} scale={1.4} />
        ))}
      </View>
      <PlantPhoto uri={null} variant="thumb" glyph="cactus" label={t('plants:growth.cactus')} />
      <ListItem glyph="rosette" label={t('plants:growth.succulent_rosette')} value="Echeveria elegans" onPress={() => undefined} />
      <EmptyState body={t('watering:today.empty')} />
      <Button label={t('common:actions.waterAll')} onPress={() => undefined} />
      <Button kind="secondary" label={t('common:actions.addPlant')} onPress={() => undefined} />
    </View>
  );
}

function Variant({ lng, scheme, scale }: { lng: Language; scheme: ColorScheme; scale: number }) {
  const instance = useMemo(() => i18n.cloneInstance({ lng }), [lng]);
  return (
    <I18nextProvider i18n={instance}>
      <ThemeProvider scheme={scheme} fontScale={scale}>
        <Specimen />
      </ThemeProvider>
    </I18nextProvider>
  );
}

export default function GalleryScreen() {
  const { t } = useTranslation();
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <Screen>
      <Text variant="title">{t('gallery.title')}</Text>
      {SUPPORTED_LANGUAGES.map((lng) =>
        SCHEMES.map((scheme) =>
          FONT_SCALES.map((scale) => (
            <View key={`${lng}-${scheme}-${scale}`} style={styles.variant}>
              <Text variant="overline" color="inkMuted">
                {`${t('gallery.language', { value: lng })} · ${t(scheme === 'light' ? 'gallery.light' : 'gallery.dark')} · ${t('gallery.fontScale', { value: scale * 100 })}`}
              </Text>
              <Variant lng={lng} scheme={scheme} scale={scale} />
            </View>
          )),
        ),
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  variant: { gap: space.xs },
  specimen: { gap: space.sm, padding: space.md },
  glyphs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
