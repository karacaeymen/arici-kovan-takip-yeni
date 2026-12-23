import type { ReactNode } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';

import { useLoop } from './useLoop';

// Sağa sola sallanma (tasarım v5 `.wob`): kraliçe diskinin üstündeki taç.

export interface WobbleProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Wobble({ children, style }: WobbleProps) {
  const t = useLoop({ duration: 2600, easing: 'linear' });
  const rotate = t.interpolate({
    inputRange: [0, 0.25, 0.75, 1],
    outputRange: ['0deg', '-9deg', '9deg', '0deg'],
  });
  return (
    <Animated.View style={[style, { transformOrigin: 'bottom', transform: [{ rotate }] }]}>
      {children}
    </Animated.View>
  );
}
