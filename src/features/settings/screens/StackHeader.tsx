import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { HoneycombBackdrop } from '../../../components/ui/HoneycombBackdrop/HoneycombBackdrop';

import { t } from '../../../i18n';
import {
  colors,
  CONTROL_BORDER,
  MIN_TOUCH_SIZE,
  PRESS_SCALE,
  radius,
  shadows,
  typography,
} from '../../../theme';

// Sekmelerin dışındaki yığın ekranlarının (arılık, kovan, kraliçe, senkron ayrıntısı) ortak
// başlık ayarı (tasarım v5 "Petek ve cam"): krem zemin, gölgesiz, yuvarlak başlık ve 56 dp yuvarlak
// cam geri düğmesi. Ekranların altına petek deseni serilir (`stackProps` → `screenLayout`).
// Rota dosyaları yalnızca ekran dosyalarını import edebildiği için `TabsHeader` gibi burada durur.

function BackButton() {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.back')}
      onPress={() => router.back()}
      style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
    >
      <MaterialCommunityIcons name="arrow-left" size={26} color={colors.text} />
    </Pressable>
  );
}

export const stackScreenOptions = {
  headerBackButtonDisplayMode: 'minimal' as const,
  headerShadowVisible: false,
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily: typography.heading.fontFamily, fontSize: 24 },
  contentStyle: { backgroundColor: 'transparent' },
  headerLeft: ({ canGoBack }: { canGoBack?: boolean }) => (canGoBack ? <BackButton /> : null),
};

/** Yığın ekranının altına petek deseni serer (`<Stack screenLayout={renderStackScene}>`). */
export const renderStackScene = ({ children }: { children: ReactNode }) => (
  <View style={styles.scene}>
    <HoneycombBackdrop />
    {children}
  </View>
);

/** `<Stack {...stackProps()}>`: ortak başlık ayarı ve petek desenli zemin bir arada. */
export const stackProps = () => ({
  screenOptions: stackScreenOptions,
  screenLayout: renderStackScene,
});

const styles = StyleSheet.create({
  scene: { flex: 1 },
  back: {
    width: MIN_TOUCH_SIZE,
    height: MIN_TOUCH_SIZE,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: CONTROL_BORDER - 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassButton,
    ...shadows.card,
  },
  backPressed: { backgroundColor: colors.glassButtonPressed, transform: [{ scale: PRESS_SCALE }] },
});
