import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '../../../components/ui/BottomSheet/BottomSheet';
import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Konum için açık rıza (TODO.md T2.1). Telefonun izin penceresinden ÖNCE gösterilir: konumun
// neden istendiğini, ne zaman alındığını ve nerede saklandığını anlatır. Kullanıcı istemezse
// konumu elle girer. İzin daha önce kalıcı kapatıldıysa ayarlara yönlendirir.

export interface LocationConsentModalProps {
  visible: boolean;
  /** `false`: telefon artık izin sormaz; "Konumumu kullan" yerine ayarlar düğmesi çıkar. */
  canAskAgain: boolean;
  onAllow: () => void;
  onOpenSettings: () => void;
  onManual: () => void;
  onClose: () => void;
}

const POINTS = [
  { icon: 'weather-partly-cloudy', key: 'location.consent.body' },
  { icon: 'crosshairs-gps', key: 'location.consent.once' },
  { icon: 'shield-account-outline', key: 'location.consent.stored' },
] as const;

export function LocationConsentModal({
  visible,
  canAskAgain,
  onAllow,
  onOpenSettings,
  onManual,
  onClose,
}: LocationConsentModalProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('location.consent.title')}>
      <View style={styles.points}>
        {POINTS.map((point) => (
          <View key={point.key} style={styles.point}>
            <MaterialCommunityIcons name={point.icon} size={26} color={colors.secondary} />
            <Text style={styles.text}>{t(point.key)}</Text>
          </View>
        ))}
      </View>
      {canAskAgain ? null : <Text style={styles.blocked}>{t('location.consent.blocked')}</Text>}
      <View style={styles.actions}>
        {canAskAgain ? (
          <Button label={t('location.consent.allow')} icon="crosshairs-gps" onPress={onAllow} />
        ) : (
          <Button
            label={t('location.consent.openSettings')}
            icon="cog-outline"
            onPress={onOpenSettings}
          />
        )}
        <Button variant="text" label={t('location.consent.manual')} onPress={onManual} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  points: { gap: spacing.md },
  point: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  text: { ...typography.body, flex: 1, color: colors.text },
  blocked: { ...typography.captionStrong, color: colors.text },
  actions: { gap: spacing.sm, marginTop: spacing.lg },
});
