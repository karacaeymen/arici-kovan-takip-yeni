import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg';

import { colors } from '../../../theme';

// Petek altıgeni (tasarım v5 "Petek ve cam"): sivri ucu yukarıda altıgen; logo, sayaç, kovan
// numarası plakası, görev onayı ve etkin sekme bu şekli kullanır. `fill: 'honey'` yukarıdan aşağı
// bal geçişi çizer. İçerik altıgenin ortasına yerleşir. Süs olduğu için ekran okuyucu şekli okumaz;
// anlamı içindeki yazı ya da çevresindeki etiket taşır.

export interface HexagonProps {
  /** Genişlik; yükseklik verilmezse sivri altıgenin oranıyla (×1.15) hesaplanır. */
  size: number;
  height?: number;
  /** Düz renk ya da `honey` (açık baldan koyu bala geçiş). */
  fill?: string;
  /** İnce kenar rengi (ör. boş onay kutusu). */
  stroke?: string;
  strokeWidth?: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const HEX_RATIO = 1.15;

/** w×h kutusuna sığan sivri altıgenin köşeleri (kenar kalınlığı kadar içeride). */
function hexPoints(w: number, h: number, inset: number): string {
  const l = inset;
  const r = w - inset;
  const t = inset;
  const b = h - inset;
  const cx = w / 2;
  return [
    [cx, t],
    [r, h * 0.25],
    [r, h * 0.75],
    [cx, b],
    [l, h * 0.75],
    [l, h * 0.25],
  ]
    .map(([x, y]) => `${x},${y}`)
    .join(' ');
}

export function Hexagon({
  size,
  height,
  fill = colors.honeyTint,
  stroke,
  strokeWidth = 0,
  children,
  style,
  testID,
}: HexagonProps) {
  const id = `hex${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const h = height ?? Math.round(size * HEX_RATIO);
  const honey = fill === 'honey';
  return (
    <View testID={testID} style={[{ width: size, height: h }, styles.box, style]}>
      <Svg
        width={size}
        height={h}
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {honey ? (
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.honeyLight} />
              <Stop offset="1" stopColor={colors.primary} />
            </LinearGradient>
          </Defs>
        ) : null}
        <Polygon
          points={hexPoints(size, h, strokeWidth / 2)}
          fill={honey ? `url(#${id})` : fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
