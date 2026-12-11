import { layout, radius, space } from '@sedum/shared/theme';
import { Pressable, StyleSheet, View } from 'react-native';
import type { PlantGlyph, SpaceGlyph } from '@/theme/glyphs';
import { useTheme } from '@/theme/ThemeProvider';
import { Glyph } from './Glyph';
import { Text } from './Text';

export type Choice<T extends string> = { value: T; label: string; hint?: string; glyph?: PlantGlyph | SpaceGlyph };

type Props<T extends string> = {
  label: string;
  choices: readonly Choice<T>[];
  /** Single choice when `selected` is a value; multiple when it is an array. */
  selected: T | readonly T[] | null;
  onSelect: (value: T) => void;
  layoutKind?: 'wrap' | 'stack';
};

/** Wrapping chips (or stacked cards with a hint) with radio/checkbox semantics; selection shown by fill and a mark. */
export function ChoiceChips<T extends string>({ label, choices, selected, onSelect, layoutKind = 'wrap' }: Props<T>) {
  const { colors } = useTheme();
  const multi = Array.isArray(selected);
  const isOn = (v: T) => (multi ? (selected as readonly T[]).includes(v) : selected === v);
  return (
    <View accessibilityRole={multi ? undefined : 'radiogroup'} accessibilityLabel={label} style={layoutKind === 'wrap' ? styles.wrap : styles.stack}>
      {choices.map((c) => {
        const on = isOn(c.value);
        return (
          <Pressable
            key={c.value}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={multi ? { checked: on } : { selected: on }}
            accessibilityLabel={c.hint ? `${c.label}, ${c.hint}` : c.label}
            onPress={() => onSelect(c.value)}
            style={({ pressed }) => [
              layoutKind === 'wrap' ? styles.chip : styles.card,
              { backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : colors.hairline, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <View style={styles.labelRow}>
              {c.glyph ? <Glyph name={c.glyph} color={on ? 'primaryOn' : 'primary'} /> : null}
              <Text variant="bodyStrong" color={on ? 'primaryOn' : 'ink'} style={styles.label}>
                {c.label}
              </Text>
            </View>
            {c.hint ? (
              <Text variant="callout" color={on ? 'primaryOn' : 'inkMuted'}>
                {c.hint}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  stack: { gap: space.xs },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  label: { flexShrink: 1 },
  chip: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: space.md,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: layout.hairlineWidth,
  },
  card: { minHeight: layout.minTouchTarget, padding: space.md, borderRadius: radius.chip, borderWidth: layout.hairlineWidth, gap: space.xxs },
});
