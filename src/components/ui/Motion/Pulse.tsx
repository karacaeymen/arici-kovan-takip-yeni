import { Animated, StyleSheet, View } from 'react-native';

import { useLoop } from './useLoop';

// Nabız atan nokta (tasarım v5 `.pulse`): "her şey güncel" gibi canlı durumu gösterir. Noktanın
// çevresinde halka büyüyerek söner. Renk tek başına anlam taşımaz: yanında her zaman yazı vardır.

export interface PulseProps {
  color: string;
  size?: number;
}

export function Pulse({ color, size = 12 }: PulseProps) {
  const t = useLoop({ duration: 1800, easing: 'linear', rest: 1 });
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] });
  const opacity = t.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });
  const dot = { width: size, height: size, borderRadius: size / 2, backgroundColor: color };
  return (
    <View
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[StyleSheet.absoluteFill, dot, { opacity, transform: [{ scale }] }]} />
      <View style={dot} />
    </View>
  );
}
