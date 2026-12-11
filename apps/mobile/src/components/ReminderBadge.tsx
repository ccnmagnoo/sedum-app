import { radius, space } from '@sedum/shared/theme';
import type { Reminder } from '@sedum/engine';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

/** WATER / CHECK chip. Color is never the only signal: the label always says what to do (SPECS 19.3). */
export function ReminderBadge({ reminder }: { reminder: Reminder }) {
  const { t } = useTranslation('watering');
  const { colors } = useTheme();
  const tone = reminder === 'WATER' ? 'water' : 'clay';
  return (
    <View style={[styles.chip, { backgroundColor: colors.surface2 }]}>
      <View style={[styles.dot, { backgroundColor: colors[tone] }]} />
      <Text variant="callout" color={tone}>
        {t(`reminder.${reminder}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.xxs,
    borderRadius: radius.pill,
  },
  dot: { width: space.xs, height: space.xs, borderRadius: radius.pill },
});
