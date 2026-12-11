import { useTranslation } from 'react-i18next';
import { EmptyState, Screen, Text } from '@/components';

export default function PlantsScreen() {
  const { t } = useTranslation(['plants', 'common']);
  return (
    <Screen>
      <Text variant="display" accessibilityRole="header">
        {t('common:tabs.plants')}
      </Text>
      <EmptyState title={t('plants:empty.title')} body={t('plants:empty.body')} />
    </Screen>
  );
}
