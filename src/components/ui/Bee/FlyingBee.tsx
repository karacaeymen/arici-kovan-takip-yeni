import { Animated, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useLoop } from '../Motion/useLoop';
import { Bee } from './Bee';

// Ekranın üstünden süzülerek geçen arı (tasarım v5 `.bee`): soldan sağa dalgalanarak uçar, sonra
// baştan başlar. Dokunmayı engellemez. Hareketi azalt açıksa `rest` noktasında durur.
// Konumu `style` ile verilir (ör. `{ top: 84 }`); yatay yol `span` genişliğindedir.

export interface FlyingBeeProps {
  size?: number;
  /** Uçuş yolunun genişliği (px). */
  span?: number;
  style?: StyleProp<ViewStyle>;
}

export function FlyingBee({ size = 40, span = 460, style }: FlyingBeeProps) {
  const t = useLoop({ duration: 9000, easing: 'linear', rest: 0.62 });
  const steps = [0, 0.25, 0.5, 0.75, 1];
  const translateX = t.interpolate({
    inputRange: steps,
    outputRange: steps.map((s) => -60 + s * (span + 60)),
  });
  const translateY = t.interpolate({ inputRange: steps, outputRange: [30, 0, 40, 6, 28] });
  const rotate = t.interpolate({
    inputRange: steps,
    outputRange: ['8deg', '-6deg', '8deg', '-6deg', '8deg'],
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.root, style, { transform: [{ translateX }, { translateY }, { rotate }] }]}
    >
      <Bee size={size} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0 },
});
