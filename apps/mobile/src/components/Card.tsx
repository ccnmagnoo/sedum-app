import { layout, radius, shadow, space } from '@sedum/shared/theme';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

/** Flat surface with a hairline; soft shadow on iOS, tonal surface on Android (SPECS 19.5). */
export function Card({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.hairline },
        Platform.OS === 'ios' && {
          shadowColor: colors.ink,
          shadowOpacity: shadow.opacity,
          shadowRadius: shadow.blur / 2,
          shadowOffset: { width: 0, height: shadow.offsetY },
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: layout.hairlineWidth, padding: space.lg, gap: space.xs },
});
