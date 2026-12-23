import type { ReactNode } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';

import { useLoop } from './useLoop';

// Yavaşça dönme (tasarım v5 `.spin` / `.orbit`): hava kartındaki güneş, kovanın çevresinde dönen arı.

export interface SpinProps {
  children: ReactNode;
  /** Bir tur (ms). */
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

export function Spin({ children, duration = 18000, style }: SpinProps) {
  const t = useLoop({ duration, easing: 'linear' });
  const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return <Animated.View style={[style, { transform: [{ rotate }] }]}>{children}</Animated.View>;
}
