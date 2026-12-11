import { useTranslation } from 'react-i18next';
import { EmptyState, Screen, Text } from '@/components';

/** "Today" (SPECS 2.2 #1). The round and "Water all" arrive in M2. */
export default function TodayScreen() {
  const { t } = useTranslation('watering');
  return (
    <Screen>
      <Text variant="display" accessibilityRole="header">
        {t('today.greeting')}
      </Text>
      <EmptyState body={t('today.empty')} />
    </Screen>
  );
}
