import type { ReactNode } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';

import { useLoop } from './useLoop';

// Hafifçe yukarı aşağı süzülme (tasarım v5 `.bob`): kovan simgeleri, logo, süs altıgenleri.

export interface BobProps {
  children: ReactNode;
  /** Gecikme (ms): yan yana öğeler sırayla süzülsün. */
  delay?: number;
  /** Yukarı çıkış (px). */
  distance?: number;
  style?: StyleProp<ViewStyle>;
}

export function Bob({ children, delay = 0, distance = 5, style }: BobProps) {
  const t = useLoop({ duration: 3000, delay });
  const translateY = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -distance, 0] });
  return <Animated.View style={[style, { transform: [{ translateY }] }]}>{children}</Animated.View>;
}
