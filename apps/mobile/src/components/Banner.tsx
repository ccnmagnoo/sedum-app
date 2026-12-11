import { radius, space } from '@sedum/shared/theme';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from './Button';
import { Text } from './Text';

/** Calm notice with one optional action (e.g. reminders are off, SPECS 10). Never alarmist. */
export function Banner({ body, action }: { body: string; action?: { label: string; onPress: () => void } }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: colors.surface2 }]} accessibilityRole="summary">
      <Text variant="callout">{body}</Text>
      {action ? <Button kind="secondary" label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { borderRadius: radius.chip, padding: space.md, gap: space.sm } });
