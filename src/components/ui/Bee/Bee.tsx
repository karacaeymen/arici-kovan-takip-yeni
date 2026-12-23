import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { colors } from '../../../theme';
import { useLoop } from '../Motion/useLoop';

// Arı çizimi (tasarım v5): bal rengi gövde, iki çizgi, beyaz kanatlar. Kanatlar hızla çırpar;
// hareketi azalt açıksa durur. Süstür, ekran okuyucu okumaz. Uçuşu `FlyingBee` verir.

export interface BeeProps {
  /** Genişlik; yükseklik oranla (40×32). */
  size?: number;
}

const INK = colors.text;

export function Bee({ size = 40 }: BeeProps) {
  const t = useLoop({ duration: 120, easing: 'linear' });
  const scaleY = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.35, 1] });
  const scale = size / 40;
  const height = 32 * scale;
  return (
    <View
      style={{ width: size, height }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transformOrigin: `50% ${17 * scale}px`, transform: [{ scaleY }] },
        ]}
      >
        <Svg width={size} height={height} viewBox="0 0 40 32">
          <Ellipse cx={16} cy={9} rx={6} ry={8} fill="#FFFFFF" stroke={INK} strokeWidth={1.5} />
          <Ellipse cx={24} cy={9} rx={6} ry={8} fill="#FFFFFF" stroke={INK} strokeWidth={1.5} />
        </Svg>
      </Animated.View>
      <Svg width={size} height={height} viewBox="0 0 40 32" style={StyleSheet.absoluteFill}>
        <Ellipse
          cx={20}
          cy={20}
          rx={13}
          ry={9}
          fill={colors.primary}
          stroke={INK}
          strokeWidth={1.5}
        />
        <Path d="M16 12v16M23 12v16" stroke={INK} strokeWidth={3} />
        <Circle cx={30} cy={18} r={1.6} fill={INK} />
      </Svg>
    </View>
  );
}
