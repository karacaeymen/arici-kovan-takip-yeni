import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '../../../theme';
import { useLoop } from '../Motion/useLoop';

// Ekranların arka planı (tasarım v5 "Petek ve cam"): krem zeminde ince bal rengi petek deseni ve
// köşelerde yavaşça süzülen iki yumuşak bal lekesi. Cam kartlar bunun üstünde durur ve deseni
// hafifçe gösterir. Dokunmayı engellemez, ekran okuyucu okumaz. Sekme ve yığın ekranlarının
// sarmalayıcısı (`TabsHeader`, `StackHeader`) ve giriş düzeni bunu en alta koyar.

/** Petek gözü (tasarımdaki 28×48,5 desen ×1,5). */
const CELL_W = 42;
const CELL_H = 72.75;
const CELL_PATH = 'M21 0L42 12.12V36.37L21 48.5L0 36.37V12.12ZM21 48.5V72.75';
const GLOW = 300;

function Glow({ color, opacity, delay }: { color: string; opacity: number; delay: number }) {
  const t = useLoop({ duration: 12000, delay });
  const translateX = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 24, 0] });
  const translateY = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -18, 0] });
  const id = `glow${color.replace('#', '')}`;
  return (
    <Animated.View
      style={{ width: GLOW, height: GLOW, transform: [{ translateX }, { translateY }] }}
    >
      <Svg width={GLOW} height={GLOW}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={GLOW / 2} cy={GLOW / 2} r={GLOW / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

export function HoneycombBackdrop() {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.root]}
    >
      <View style={styles.topRight}>
        <Glow color={colors.honeyGlow} opacity={0.8} delay={0} />
      </View>
      <View style={styles.bottomLeft}>
        <Glow color={colors.honeyGlowSoft} opacity={0.9} delay={6000} />
      </View>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern id="honeycomb" width={CELL_W} height={CELL_H} patternUnits="userSpaceOnUse">
            <Path d={CELL_PATH} fill="none" stroke={colors.honeycombLine} strokeWidth={1} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#honeycomb)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.background, overflow: 'hidden' },
  topRight: { position: 'absolute', top: -110, right: -120 },
  bottomLeft: { position: 'absolute', bottom: 40, left: -140 },
});
