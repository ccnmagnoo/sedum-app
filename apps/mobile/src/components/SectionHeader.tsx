import { space } from '@sedum/shared/theme';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';

/** Small caps section label (Today's spaces, settings groups). */
export function SectionHeader({ title, trailing }: { title: string; trailing?: string }) {
  return (
    <View style={styles.row}>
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
  row: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs, paddingTop: space.sm },
  title: { flex: 1 },
});
