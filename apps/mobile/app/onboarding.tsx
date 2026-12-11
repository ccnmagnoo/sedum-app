import { CLIMATE_ZONES, type ClimateZone, type Hemisphere } from '@sedum/catalog';
import { APP_NAME } from '@sedum/shared/brand';
import { space } from '@sedum/shared/theme';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, ChoiceChips, Screen, Text } from '@/components';
import { LANGUAGE_CHOICES, type LanguageChoice } from '@/features/settings/domain/settings';
import { setHome, setSetting } from '@/services/actions';
import { requestNotifications } from '@/services/notifications';
import { useSnapshot } from '@/services/SnapshotProvider';

const STEPS = ['welcome', 'language', 'notifications', 'climate', 'ready'] as const;
type Step = (typeof STEPS)[number];

/** First launch (REQ-ONB-01): language → reminders explained in context → climate → first plant. All skippable. */
export default function Onboarding() {
  const { t } = useTranslation(['common', 'settings']);
  const s = useSnapshot();
  const [step, setStep] = useState<Step>('welcome');
  const [zone, setZone] = useState<ClimateZone>(s.home.zone);
  const [hemisphere, setHemisphere] = useState<Hemisphere>(s.home.hemisphere);
  const next = () => setStep(STEPS[Math.min(STEPS.indexOf(step) + 1, STEPS.length - 1)] as Step);

  const finish = (addPlant: boolean) => {
    if (!s.hasHome) setHome({ ...s.home, zone, hemisphere });
    setSetting('onboardingDone', true);
    router.replace('/');
    if (addPlant) router.push('/add-plant');
  };

  const skip = <Button kind="secondary" label={t('common:actions.skip')} onPress={step === 'ready' ? () => finish(false) : next} />;

  return (
    <Screen>
      {step === 'welcome' && (
        <View style={styles.block}>
          <Text variant="display" accessibilityRole="header">
            {APP_NAME}
          </Text>
          <Text variant="title" color="primary">
            {t('common:brand.tagline')}
          </Text>
          <Text>{t('common:onboarding.welcomeBody')}</Text>
          <Button label={t('common:onboarding.start')} onPress={next} />
        </View>
      )}

      {step === 'language' && (
        <View style={styles.block}>
          <Text variant="title" accessibilityRole="header">
            {t('common:onboarding.languageTitle')}
          </Text>
          <ChoiceChips<LanguageChoice>
            label={t('common:onboarding.languageTitle')}
            layoutKind="stack"
            selected={s.settings.language}
            onSelect={(v) => setSetting('language', v)}
            choices={LANGUAGE_CHOICES.map((v) => ({ value: v, label: v === 'system' ? t('settings:languageSystem') : t(`settings:languages.${v}`) }))}
          />
          <Button label={t('common:actions.next')} onPress={next} />
        </View>
      )}

      {step === 'notifications' && (
        <View style={styles.block}>
          <Text variant="title" accessibilityRole="header">
            {t('common:onboarding.notificationsTitle')}
          </Text>
          <Text>{t('common:onboarding.notificationsBody')}</Text>
          <Button
            label={t('common:actions.allow')}
            onPress={() => {
              void requestNotifications().finally(next);
            }}
          />
          <Button kind="secondary" label={t('common:actions.notNow')} onPress={next} />
        </View>
      )}

      {step === 'climate' && (
        <View style={styles.block}>
          <Text variant="title" accessibilityRole="header">
            {t('common:onboarding.climateTitle')}
          </Text>
          <Text color="inkMuted">{t('common:onboarding.climateBody')}</Text>
          <ChoiceChips<ClimateZone>
            label={t('common:onboarding.climateTitle')}
            layoutKind="stack"
            selected={zone}
            onSelect={setZone}
            choices={CLIMATE_ZONES.map((z) => ({ value: z, label: t(`common:climate.${z}`), hint: t(`common:climate.${z}Hint`) }))}
          />
          <Text variant="headline">{t('common:onboarding.hemisphereTitle')}</Text>
          <ChoiceChips<Hemisphere>
            label={t('common:onboarding.hemisphereTitle')}
            selected={hemisphere}
            onSelect={setHemisphere}
            choices={[
              { value: 'N', label: t('common:climate.north') },
              { value: 'S', label: t('common:climate.south') },
            ]}
          />
          <Button
            label={t('common:actions.next')}
            onPress={() => {
              setHome({ ...s.home, zone, hemisphere });
              next();
            }}
          />
        </View>
      )}

      {step === 'ready' && (
        <View style={styles.block}>
          <Text variant="title" accessibilityRole="header">
            {t('common:onboarding.firstPlantTitle')}
          </Text>
          <Text>{t('common:onboarding.firstPlantBody')}</Text>
          <Button label={t('common:actions.addPlant')} onPress={() => finish(true)} />
        </View>
      )}

      {step !== 'welcome' && skip}
    </Screen>
  );
}

const styles = StyleSheet.create({ block: { gap: space.md, paddingTop: space.xxl } });
