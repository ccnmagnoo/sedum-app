import { radius, space } from '@sedum/shared/theme';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

/** Designed empty state (REQ-UX-09). Original botanical illustration arrives with the illustration set. */
export function EmptyState({ title, body, action }: { title?: string; body: string; action?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: colors.primarySoft }]}>
      {title ? <Text variant="title">{title}</Text> : null}
      <Text variant="body" color="ink">
        {body}
      </Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.card, padding: space.xl, gap: space.sm },
});
