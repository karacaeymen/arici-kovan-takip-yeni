import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing } from '../../../theme';
import { CameraView } from '../components/CameraView';
import { ScanOverlay } from '../components/ScanOverlay';
import { useQrScan } from '../hooks/useQrScan';

/**
 * QR okut (TODO.md T2.8): kovan etiketini okuyup kovanın ekranını açar. Kovan ekranı tarayıcının
 * yerine geçer; oradan geri dönünce kamera yeniden açılmaz. `purpose="session"`: toplu denetimden
 * açılmıştır (T3.2); okunan kovanla denetim ekranına geri dönülür.
 */
export function ScannerScreen({ purpose }: { purpose?: 'session' }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qr = useQrScan((route) =>
    purpose === 'session'
      ? router.dismissTo({ pathname: '/inspections/session', params: { hiveId: route.params.id } })
      : router.replace(route),
  );
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (qr.granted === null) return <View style={styles.screen} />;

  if (!qr.granted) {
    return (
      <View style={[styles.screen, styles.permission, { paddingBottom: insets.bottom }]}>
        <EmptyState
          icon="camera-outline"
          title={t('scanner.permission.title')}
          message={t(qr.canAskAgain ? 'scanner.permission.message' : 'scanner.permission.blocked')}
          actionLabel={t(
            qr.canAskAgain ? 'scanner.permission.allow' : 'scanner.permission.openSettings',
          )}
          onAction={qr.askPermission}
        />
        <Button variant="secondary" icon="close" label={t('common.close')} onPress={close} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {/* Kamera açılamadıysa kaldırılır; "Tekrar okut" yeniden kurar. */}
      {qr.error === 'camera' ? null : <CameraView onScan={qr.scan} onError={qr.cameraFailed} />}
      <ScanOverlay error={qr.error} onRetry={qr.retry} onClose={close} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  permission: { justifyContent: 'center', paddingHorizontal: spacing.screen },
});
