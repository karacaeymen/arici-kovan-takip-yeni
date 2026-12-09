import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '../../../theme';
import { useGlassTarget } from './GlassTarget';

// Cam yüzey (tasarım v4 "Bal, cam"): arkasındaki içerik bulanık görünür. iOS'ta gerçek bulanıklık
// (expo-blur) ve üstünde hafif renk katmanı; web'de de aynı (tarayıcının backdrop-filter'ı).
// Android'de odaktaki ekranın `GlassTarget`'ı bulanıklaştırılır (Android 12+; daha eskisinde ve hedef
// yokken neredeyse opak düz renk). Köşe ve kenar `style` ile verilir; taşan bulanıklık kesilir.

export interface GlassSurfaceProps {
  /** `bar`: yüzen sekme çubuğu (daha saydam) · `header`: üst başlık. */
  tone: 'bar' | 'header';
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  testID?: string;
}

const BLUR_INTENSITY = 60;

export function GlassSurface({ tone, style, children, testID }: GlassSurfaceProps) {
  const target = useGlassTarget();
  const android = Platform.OS === 'android';
  if (android && !target) {
    return (
      <View testID={testID} style={[styles.base, { backgroundColor: colors.glassSolid }, style]}>
        {children}
      </View>
    );
  }
  return (
    <View testID={testID} style={[styles.base, style]}>
      <BlurView
        intensity={BLUR_INTENSITY}
        tint="light"
        blurMethod={android ? 'dimezisBlurViewSdk31Plus' : undefined}
        blurTarget={android && target ? target : undefined}
        style={StyleSheet.absoluteFill}
      />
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
