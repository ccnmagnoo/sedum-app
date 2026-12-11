import { useTranslation } from 'react-i18next';
import { EmptyState, Screen, Text } from '@/components';

export default function CalendarScreen() {
  const { t } = useTranslation(['watering', 'common']);
  return (
    <Screen>
      <Text variant="display" accessibilityRole="header">
        {t('common:tabs.calendar')}
      </Text>
      <EmptyState body={t('watering:calendar.empty')} />
    </Screen>
  );
}
