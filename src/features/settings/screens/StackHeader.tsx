import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { t } from '../../../i18n';
import { colors, CONTROL_BORDER, MIN_TOUCH_SIZE, radius, typography } from '../../../theme';

// Sekmelerin dışındaki yığın ekranlarının (arılık, kovan, kraliçe, senkron ayrıntısı) ortak
// başlık ayarı (tasarım v2): krem zemin, gölgesiz, serif başlık ve 56 dp kenarlıklı geri düğmesi.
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
  headerTitleStyle: { fontFamily: typography.heading.fontFamily, fontSize: 22 },
  contentStyle: { backgroundColor: colors.background },
  headerLeft: ({ canGoBack }: { canGoBack?: boolean }) => (canGoBack ? <BackButton /> : null),
};

const styles = StyleSheet.create({
  back: {
    width: MIN_TOUCH_SIZE,
    height: MIN_TOUCH_SIZE,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: CONTROL_BORDER,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  backPressed: { backgroundColor: colors.surfaceAlt },
});
