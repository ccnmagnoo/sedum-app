import { space } from '@sedum/shared/theme';
import { StyleSheet, View } from 'react-native';
import type { SpaceGlyph } from '@/theme/glyphs';
import { Glyph } from './Glyph';
import { Text } from './Text';

/** Small caps section label (Today's spaces, settings groups). */
export function SectionHeader({ title, trailing, glyph }: { title: string; trailing?: string; glyph?: SpaceGlyph }) {
  return (
    <View style={styles.row}>
      {glyph ? <Glyph name={glyph} color="inkMuted" scale={0.9} /> : null}
      <Text variant="overline" color="inkMuted" accessibilityRole="header" style={styles.title}>
        {title.toLocaleUpperCase()}
      </Text>
      {trailing ? (
        <Text variant="caption" color="inkMuted" tabular>
          {trailing}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingTop: space.sm },
  title: { flex: 1 },
});
