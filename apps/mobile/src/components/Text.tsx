import { typeScale, type ColorToken, type TypeVariant } from '@sedum/shared/theme';
import { Text as RNText, type TextProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

type Props = TextProps & { variant?: TypeVariant; color?: ColorToken; tabular?: boolean };

/** Themed text. Scales with the system font size up to 200 % (REQ-UX-06). */
export function Text({ variant = 'body', color = 'ink', tabular, style, ...rest }: Props) {
  const { colors, fontScale } = useTheme();
  const t = typeScale[variant];
  return (
    <RNText
      maxFontSizeMultiplier={2}
      style={[
        t,
        fontScale !== 1 && { fontSize: t.fontSize * fontScale, lineHeight: t.lineHeight * fontScale },
        { color: colors[color] },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
      {...rest}
    />
  );
}
