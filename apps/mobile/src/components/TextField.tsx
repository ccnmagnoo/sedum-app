import { layout, radius, space, typeScale } from '@sedum/shared/theme';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

type Props = Omit<TextInputProps, 'style'> & { label: string };

/** Labelled text input; scales with the system font size (REQ-UX-06). */
export function TextField({ label, ...rest }: Props) {
  const { colors, fontScale } = useTheme();
  return (
    <View style={styles.box}>
      <Text variant="callout" color="inkMuted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.inkMuted}
        maxFontSizeMultiplier={2}
        style={[
          styles.input,
          typeScale.body,
          fontScale !== 1 && { fontSize: typeScale.body.fontSize * fontScale },
          { color: colors.ink, backgroundColor: colors.surface, borderColor: colors.hairline },
        ]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.xxs },
  input: { minHeight: layout.minTouchTarget, paddingHorizontal: space.md, borderRadius: radius.chip, borderWidth: layout.hairlineWidth },
});
