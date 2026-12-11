import { space } from '@sedum/shared/theme';
import type { ColorScheme } from '@sedum/shared/theme';
import { friendlyMeasure, REASON_CODES, reserveFraction, reserveLevel, roundSummary } from '@sedum/engine';
import { Redirect } from 'expo-router';
import { useMemo } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, Card, EmptyState, ReminderBadge, Screen, Text } from '@/components';
import i18n from '@/i18n';
import { SUPPORTED_LANGUAGES, type Language } from '@/i18n/languages';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

const SCHEMES: ColorScheme[] = ['light', 'dark'];
const FONT_SCALES = [1, 1.5, 2];

/** Every component used in a screen, in light/dark × 3 font scales × 3 languages (REQ-UX-08). Dev builds only. */
function Specimen() {
  const { t } = useTranslation(['common', 'watering']);
  const { colors } = useTheme();
  const m = friendlyMeasure(150);
  const round = roundSummary([68, 230, 90]);
  const single = roundSummary([68]);
  const level = reserveLevel(reserveFraction(3.6, 7.2));
  return (
    <View style={[styles.specimen, { backgroundColor: colors.bg }]}>
      <Text variant="title">{t('common:brand.tagline')}</Text>
      <Card>
        <Text variant="headline">{t('common:gallery.sampleCard')}</Text>
        <Text color="inkMuted">{t('common:gallery.sampleBody')}</Text>
        <Text tabular>{m ? `≈ 150 ml · ${t(`watering:units.${m.unit}`, { count: m.count })}` : '≈ 150 ml'}</Text>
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
});
