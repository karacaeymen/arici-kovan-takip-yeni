import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, radius, shadows, spacing, typography } from '../../../theme';

// Uygulama logosu ve adı (tasarım v2): açık bal zeminli kutuda kovan simgesi, altında ad.
// Giriş ekranlarının üstünde durur; ekran okuyucuya yalnızca ad okunur.

export function AppLogo() {
  return (
    <View style={styles.container}>
      <View
        style={styles.mark}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <MaterialCommunityIcons name="beehive-outline" size={36} color={colors.onPrimarySoft} />
      </View>
      <Text style={styles.name}>{t('app.name')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.sm },
  mark: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.primarySoft,
    ...shadows.card,
  },
  name: {
    fontFamily: typography.bodyStrong.fontFamily,
    fontSize: 19,
    lineHeight: 26,
    color: colors.text,
  },
});
