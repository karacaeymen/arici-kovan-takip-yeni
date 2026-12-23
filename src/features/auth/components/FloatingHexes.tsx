import { StyleSheet, View } from 'react-native';

import { Hexagon } from '../../../components/ui/Hexagon/Hexagon';
import { Bob } from '../../../components/ui/Motion/Bob';
import { colors } from '../../../theme';

// Giriş ekranının kenarlarında süzülen üç açık bal altıgeni (tasarım v5): süs, dokunmayı engellemez.

const HEXES = [
  { size: 84, delay: 0, style: { top: 56, right: -14 } },
  { size: 56, delay: 1200, style: { top: 190, left: -20 } },
  { size: 40, delay: 600, style: { bottom: 60, right: 34 } },
] as const;

export function FloatingHexes() {
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {HEXES.map((hex) => (
        <Bob key={hex.size} delay={hex.delay} style={[styles.hex, hex.style]}>
          <Hexagon size={hex.size} fill={colors.honeyTint} />
        </Bob>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hex: { position: 'absolute' },
});
