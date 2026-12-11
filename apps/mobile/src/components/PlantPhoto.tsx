import { radius, size } from '@sedum/shared/theme';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import type { PlantGlyph } from '@/theme/glyphs';
import { useTheme } from '@/theme/ThemeProvider';
import { Glyph } from './Glyph';

type Props = { uri: string | null; variant: 'thumb' | 'hero'; label: string; glyph?: PlantGlyph };

/**
 * The plant's own photo is the protagonist (SPECS 19.1). Without one, the plant type's glyph on `primarySoft`
 * stands in (SPECS 19.6).
 */
export function PlantPhoto({ uri, variant, label, glyph = 'sprout' }: Props) {
  const { colors } = useTheme();
  const box = variant === 'thumb' ? styles.thumb : styles.hero;
  if (uri) {
    return <Image source={{ uri }} style={[box, { backgroundColor: colors.surface2 }]} contentFit="cover" transition={180} accessibilityLabel={label} accessible />;
  }
  const scale = variant === 'thumb' ? size.thumb / size.icon / 2 : size.hero / size.icon / 2.5;
  return (
    <View style={[box, styles.placeholder, { backgroundColor: colors.primarySoft }]} accessible accessibilityLabel={label}>
      <Glyph name={glyph} scale={scale} />
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: size.thumb, height: size.thumb, borderRadius: radius.chip },
  hero: { width: '100%', height: size.hero, borderRadius: radius.photo },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
