import { Animated } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '../../../theme';
import { useLoop } from '../Motion/useLoop';

// Logonun altından sarkan bal damlası (tasarım v5 `.drip`): ara ara uzayıp yerine döner.

export function HoneyDrip() {
  const t = useLoop({ duration: 3000, easing: 'linear' });
  const input = [0, 0.55, 0.8, 1];
  const scaleY = t.interpolate({ inputRange: input, outputRange: [1, 1, 1.35, 1] });
  const translateY = t.interpolate({ inputRange: input, outputRange: [0, 0, 5, 0] });
  return (
    <Animated.View style={{ transformOrigin: 'top', transform: [{ translateY }, { scaleY }] }}>
      <Svg width={14} height={18} viewBox="0 0 14 18">
        <Path d="M7 0C7 6 0 9 0 13a7 5 0 0 0 14 0C14 9 7 6 7 0z" fill={colors.primary} />
      </Svg>
    </Animated.View>
  );
}
