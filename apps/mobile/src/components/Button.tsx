import { layout, radius, space } from '@sedum/shared/theme';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

type Props = { label: string; onPress: () => void; kind?: 'primary' | 'secondary'; disabled?: boolean; accessibilityHint?: string };

/** Pill button (SPECS 19.5). Touch target >= 48. */
export function Button({ label, onPress, kind = 'primary', disabled, accessibilityHint }: Props) {
  const { colors } = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: primary ? colors.primary : colors.primarySoft, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
      ]}
    >
      <Text variant="bodyStrong" color={primary ? 'primaryOn' : 'primary'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
