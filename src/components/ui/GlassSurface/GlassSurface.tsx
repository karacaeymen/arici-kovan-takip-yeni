import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '../../../theme';

// Cam yüzey (tasarım v4 "Bal, cam"): arkasındaki içerik bulanık görünür. iOS'ta gerçek bulanıklık
// (expo-blur) ve üstünde hafif renk katmanı; web'de de aynı (tarayıcının backdrop-filter'ı).
// Android'de bulanıklık zayıf ve pahalı olduğundan neredeyse opak düz renk. Köşe ve kenar `style` ile verilir; taşan bulanıklık kesilir.

export interface GlassSurfaceProps {
  /** `bar`: yüzen sekme çubuğu (daha saydam) · `header`: üst başlık. */
  tone: 'bar' | 'header';
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  testID?: string;
}

const BLUR_INTENSITY = 60;

export function GlassSurface({ tone, style, children, testID }: GlassSurfaceProps) {
  if (Platform.OS === 'android') {
    return (
      <View testID={testID} style={[styles.base, { backgroundColor: colors.glassSolid }, style]}>
        {children}
      </View>
    );
  }
  return (
    <View testID={testID} style={[styles.base, style]}>
      <BlurView intensity={BLUR_INTENSITY} tint="light" style={StyleSheet.absoluteFill} />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: tone === 'bar' ? colors.glassBar : colors.glassHeader },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
});
