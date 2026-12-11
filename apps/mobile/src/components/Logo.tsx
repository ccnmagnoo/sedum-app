import { APP_NAME } from '@sedum/shared/brand';
import { MARK_COLORS, MARK_GAP, MARK_HEART, MARK_LEAVES, MARK_VIEWBOX } from '@sedum/shared/logo';
import { size as sizes, space } from '@sedum/shared/theme';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

type Props = {
  /** Mark size as a multiple of the base icon size. */
  scale?: number;
  /** Show the name (Fraunces) and the localized tagline under the mark. */
  withName?: boolean;
};

/** The Sedum rosette (same geometry as the app icon) with an optional wordmark. */
export function Logo({ scale = 4, withName = false }: Props) {
  const { t } = useTranslation('common');
  const { colors } = useTheme();
  const px = sizes.icon * scale;
  const c = MARK_VIEWBOX / 2;
  return (
    <View style={styles.wrap} accessible accessibilityRole="image" accessibilityLabel={withName ? `${APP_NAME}, ${t('brand.tagline')}` : APP_NAME}>
      <Svg width={px} height={px} viewBox={`0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}`}>
        {MARK_LEAVES.map((l) => (
          <Path
            key={`${l.tone}${l.rotate}`}
            d={l.d}
            transform={`rotate(${l.rotate} ${c} ${c})`}
            fill={MARK_COLORS[l.tone]}
            stroke={colors.bg}
            strokeWidth={MARK_GAP}
            strokeLinejoin="round"
          />
        ))}
        <Circle cx={MARK_HEART.cx} cy={MARK_HEART.cy} r={MARK_HEART.r} fill={colors.bg} />
      </Svg>
      {withName ? (
        <View style={styles.name} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Text variant="display">{APP_NAME}</Text>
          <Text variant="title" color="primary">
            {t('brand.tagline')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.md },
  name: { alignItems: 'center', gap: space.xxs },
});
