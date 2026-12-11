import { size as sizes, type ColorToken } from '@sedum/shared/theme';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { PLANT_GLYPHS, SPACE_GLYPHS, type PlantGlyph, type SpaceGlyph } from '@/theme/glyphs';

type Props = {
  name: PlantGlyph | SpaceGlyph;
  color?: ColorToken;
  /** Multiplier of the base icon size (the glyph scales with the layout, not with the font scale). */
  scale?: number;
};

const STROKE = 1.5;

/** A line glyph. Decorative: the text beside it always carries the meaning (hidden from screen readers). */
export function Glyph({ name, color = 'primary', scale = 1 }: Props) {
  const { colors } = useTheme();
  const paths: readonly string[] = name in PLANT_GLYPHS ? PLANT_GLYPHS[name as PlantGlyph] : SPACE_GLYPHS[name as SpaceGlyph];
  const px = sizes.icon * scale;
  return (
    <Svg width={px} height={px} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {paths.map((d) => (
        <Path key={d} d={d} fill="none" stroke={colors[color]} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}
