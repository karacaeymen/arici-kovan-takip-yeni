import { useEffect, useRef, type ReactNode, useState } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

import { useReducedMotion } from './useReducedMotion';

// Ekrana giriş (tasarım v5 `.enter`): öğe açılırken aşağıdan hafifçe kayarak belirir. Yalnızca bir
// kez, ilk çizimde oynar. Hareketi azalt açıksa öğe doğrudan yerinde çizilir.

export interface EnterProps {
  children: ReactNode;
  /** Gecikme (ms): liste öğeleri sırayla gelsin. */
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

const DURATION = 320;
const OFFSET = 14;

export function Enter({ children, delay = 0, style }: EnterProps) {
  const reduced = useReducedMotion();
  const progress = useState(() => new Animated.Value(1))[0];
  const played = useRef(false);
  useEffect(() => {
    if (reduced || played.current) return;
    played.current = true;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: DURATION,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [reduced, progress, delay]);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [OFFSET, 0] });
  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
