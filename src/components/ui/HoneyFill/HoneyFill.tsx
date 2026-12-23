import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '../../../theme';

// Bal dolgu (tasarım v5 `.hbtn`): yukarıdan aşağı açık baldan koyu bala geçiş. Bal düğmelerin ve
// seçili çiplerin arkasına yerleşir; köşeyi kapsayıcının `overflow: hidden`'ı keser. Basılınca
// `pressed` ile bir ton koyulaşır.

export function HoneyFill({ pressed = false }: { pressed?: boolean }) {
  const id = `honey${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={pressed ? colors.primary : colors.honeyLight} />
          <Stop offset="1" stopColor={pressed ? colors.primaryPressed : colors.primary} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
