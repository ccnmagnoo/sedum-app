import { layout, radius, space } from '@sedum/shared/theme';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion, ZoomIn } from 'react-native-reanimated';
import type { PlantGlyph } from '@/theme/glyphs';
import { useTheme } from '@/theme/ThemeProvider';
import { PlantPhoto } from './PlantPhoto';
import { Text } from './Text';

type Props = {
  name: string;
  photo: string | null;
  glyph?: PlantGlyph;
  primary: string;
  secondary?: string;
  accessibilityLabel: string;
  onOpen: () => void;
  /** "Regada" quick action (≤ 2 taps from Today, REQ-UX-03). */
  action?: { label: string; doneLabel: string; onPress: () => void };
};

/** Row of Today and lists: photo, name, measure + ml, and one action. */
export function PlantRow({ name, photo, glyph, primary, secondary, accessibilityLabel, onOpen, action }: Props) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const [done, setDone] = useState(false);
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onOpen} style={styles.main}>
        <PlantPhoto uri={photo} variant="thumb" label={name} glyph={glyph} />
        <View style={styles.text}>
          <Text variant="headline" numberOfLines={2}>
            {name}
          </Text>
          <Text variant="callout" color="inkMuted" tabular>
            {primary}
          </Text>
          {secondary ? (
            <Text variant="caption" color="inkMuted">
              {secondary}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={done ? action.doneLabel : `${action.label}: ${name}`}
          accessibilityState={{ disabled: done }}
          disabled={done}
          onPress={() => {
            setDone(true);
            action.onPress();
          }}
          style={({ pressed }) => [styles.action, { backgroundColor: done ? colors.primary : colors.primarySoft, opacity: pressed ? 0.85 : 1 }]}
        >
          {done ? (
            <Animated.View entering={reduce ? FadeIn.duration(180) : ZoomIn.duration(320)}>
              <Text variant="bodyStrong" color="primaryOn">
                {action.doneLabel}
              </Text>
            </Animated.View>
          ) : (
            <Text variant="bodyStrong" color="primary">
              {action.label}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: layout.minTouchTarget },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  text: { flex: 1, gap: space.xxs },
  action: { minHeight: layout.minTouchTarget, minWidth: layout.minTouchTarget, paddingHorizontal: space.md, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
