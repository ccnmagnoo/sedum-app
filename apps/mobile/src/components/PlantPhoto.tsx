import { radius, size } from '@sedum/shared/theme';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';

type Props = { uri: string | null; variant: 'thumb' | 'hero'; label: string };

/**
 * The plant's own photo is the protagonist (SPECS 19.1). Without one, a quiet sprout mark stands in until the
 * original botanical illustration set arrives.
 */
export function PlantPhoto({ uri, variant, label }: Props) {
  const { colors } = useTheme();
  const box = variant === 'thumb' ? styles.thumb : styles.hero;
  if (uri) {
    return <Image source={{ uri }} style={[box, { backgroundColor: colors.surface2 }]} contentFit="cover" transition={180} accessibilityLabel={label} accessible />;
  }
  const mark = variant === 'thumb' ? size.icon * 1.4 : size.thumb;
  return (
    <View style={[box, styles.placeholder, { backgroundColor: colors.primarySoft }]} accessible accessibilityLabel={label}>
      <Svg width={mark} height={mark} viewBox="0 0 24 24">
        <Path d="M12 21v-8" stroke={colors.primary} strokeWidth={1.6} strokeLinecap="round" />
        <Path d="M12 13c0-4 3-7 7-7 0 4-3 7-7 7Z" fill={colors.primary} opacity={0.85} />
        <Path d="M12 15c0-3-2.4-5.5-6-5.5 0 3 2.4 5.5 6 5.5Z" fill={colors.primary} opacity={0.6} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: size.thumb, height: size.thumb, borderRadius: radius.chip },
  hero: { width: '100%', height: size.hero, borderRadius: radius.photo },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
