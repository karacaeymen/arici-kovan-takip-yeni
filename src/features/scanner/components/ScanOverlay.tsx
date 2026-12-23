import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// Kameranın üstü (TODO.md T2.8): hedef çerçevesi; altta yönerge ya da hata ve "Kapat".

export interface ScanOverlayProps {
  error: 'unknown' | 'not_found' | 'failed' | 'camera' | null;
  onRetry: () => void;
  onClose: () => void;
}

export function ScanOverlay({ error, onRetry, onClose }: ScanOverlayProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.target}>
        <View style={styles.frame} />
      </View>
      <View style={[styles.panel, { paddingBottom: insets.bottom + spacing.screen }]}>
        {error ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.texts}>
            <Text style={styles.title}>{t(`scanner.errors.${error}_title`)}</Text>
            <Text style={styles.message}>{t(`scanner.errors.${error}_message`)}</Text>
          </View>
        ) : (
          <Text style={styles.message}>{t('scanner.instruction')}</Text>
        )}
        {error ? <Button icon="qrcode-scan" label={t('scanner.retry')} onPress={onRetry} /> : null}
        <Button variant="secondary" icon="close" label={t('common.close')} onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFill },
  target: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: {
    width: '70%',
    maxWidth: 320,
    aspectRatio: 1,
    borderWidth: 4,
    borderColor: colors.primary,
    borderRadius: radius.lg,
  },
  // Kamera görüntüsü her renkte olabilir; yazı opak zeminde okunur.
  panel: {
    gap: spacing.md,
    padding: spacing.screen,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: colors.background,
  },
  texts: { gap: spacing.xs },
  title: { ...typography.bodyStrong, color: colors.danger },
  message: { ...typography.body, color: colors.text },
});
