import { layout, space } from '@sedum/shared/theme';
import { Pressable, StyleSheet, View } from 'react-native';
import type { PlantGlyph, SpaceGlyph } from '@/theme/glyphs';
import { useTheme } from '@/theme/ThemeProvider';
import { Glyph } from './Glyph';
import { Text } from './Text';

/** Settings-style row: label, current value, opens a picker or screen. */
type Props = { label: string; value?: string; onPress?: () => void; hint?: string; glyph?: PlantGlyph | SpaceGlyph };

export function ListItem({ label, value, onPress, hint, glyph }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      accessibilityHint={hint}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.hairline, opacity: pressed ? 0.7 : 1 }]}
    >
      {glyph ? <Glyph name={glyph} /> : null}
      <View style={styles.text}>
        <Text variant="body">{label}</Text>
        {value ? (
          <Text variant="callout" color="inkMuted">
            {value}
          </Text>
        ) : null}
      </View>
      {onPress ? (
        <Text variant="body" color="inkMuted" importantForAccessibility="no">
          ›
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: layout.minTouchTarget, flexDirection: 'row', alignItems: 'center', paddingVertical: space.xs, borderBottomWidth: layout.hairlineWidth, gap: space.sm },
  text: { flex: 1, gap: space.xxs },
});
