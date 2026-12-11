import { reserveLevel } from '@sedum/engine';
import { size, space } from '@sedum/shared/theme';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const POT = 'M5 6h14l-1.6 14.2a2 2 0 0 1-2 1.8H8.6a2 2 0 0 1-2-1.8L5 6Z';
const TOP = 6;
const BOTTOM = 22;

/**
 * Pot gauge (SPECS 19.7): the water level follows the reserve (6.13). Words, never percentages; the accessible
 * label says "reserve high/medium/low".
 */
export function PotGauge({ reserve }: { reserve: number }) {
  const { t } = useTranslation('watering');
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const level = useSharedValue(reserve);
  useEffect(() => {
    level.value = reduce ? reserve : withTiming(reserve, { duration: 600 });
  }, [reserve, reduce, level]);
  const props = useAnimatedProps(() => {
    const h = (BOTTOM - TOP) * Math.max(0, Math.min(1, level.value));
    return { y: BOTTOM - h, height: h };
  });
  const label = t(`reserve.${reserveLevel(reserve)}`);
  return (
    <View style={styles.row} accessible accessibilityLabel={label}>
      <Svg width={size.gauge} height={size.gauge} viewBox="0 0 24 24">
        <Defs>
          <ClipPath id="pot">
            <Path d={POT} />
          </ClipPath>
        </Defs>
        <Path d={POT} fill={colors.surface2} />
        <AnimatedRect x={0} width={24} fill={colors.water} opacity={0.75} clipPath="url(#pot)" animatedProps={props} />
        <Path d={POT} fill="none" stroke={colors.clay} strokeWidth={1.4} />
        <Rect x={4} y={3.5} width={16} height={2.5} rx={1} fill={colors.clay} />
      </Svg>
      <Text variant="callout" color="inkMuted">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.xs } });
