import { APP_NAME } from '@sedum/shared/brand';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Card, Screen, Text } from '@/components';

export default function SettingsScreen() {
  const { t, i18n } = useTranslation(['settings', 'common']);
  const language = i18n.language as 'es' | 'en' | 'pt-BR';
  return (
    <Screen>
      <Text variant="display" accessibilityRole="header">
        {t('settings:title')}
      </Text>
      <Card>
        <Text variant="overline" color="inkMuted">
          {t('settings:language')}
        </Text>
        <Text>{t(`settings:languages.${language}`)}</Text>
      </Card>
      <Card>
        <Text variant="overline" color="inkMuted">
          {t('settings:about')}
        </Text>
        <Text variant="title">{APP_NAME}</Text>
        <Text color="inkMuted">{t('common:brand.tagline')}</Text>
        <Text variant="callout" color="inkMuted">
          {t('settings:version', { value: Constants.expoConfig?.version ?? '' })}
        </Text>
        <Text variant="callout">{t('settings:disclaimer')}</Text>
      </Card>
      {__DEV__ ? <Button kind="secondary" label={t('settings:devGallery')} onPress={() => router.push('/dev/gallery')} /> : null}
    </Screen>
  );
}
