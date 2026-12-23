import { useEffect, useRef, type ReactNode, useState } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

import { useReducedMotion } from './useReducedMotion';

// Zıplama (tasarım v5 `.pop`): seçilen sekme ikonu, işaretlenen onay. `active` false'tan true'ya
// geçince bir kez büyüyüp yerine oturur.

export interface PopProps {
  active: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Pop({ active, children, style }: PopProps) {
  const reduced = useReducedMotion();
  const scale = useState(() => new Animated.Value(1))[0];
  const previous = useRef(active);
  useEffect(() => {
    const turnedOn = active && !previous.current;
    previous.current = active;
    if (!turnedOn || reduced) return;
    scale.setValue(0.5);
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.25,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [active, reduced, scale]);
  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}
