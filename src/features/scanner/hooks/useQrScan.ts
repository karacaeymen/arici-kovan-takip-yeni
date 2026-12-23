import { useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import {
  getDeepLinkRoutingService,
  type QrRoute,
  type QrRouteError,
} from '../../../services/navigation';

/** `failed`: kovan aranırken beklenmedik hata. `camera`: kamera açılamadı. */
export type ScanError = QrRouteError | 'failed' | 'camera';

/**
 * QR okutma (TODO.md T2.8): kamera izni ve okunan kodun çözümü. Kamera aynı kodu saniyede
 * birçok kez bildirir; ilk okumadan sonra `retry()` çağrılana kadar yeni kod işlenmez.
 */
export function useQrScan(onFound: (route: QrRoute) => void) {
  const service = getDeepLinkRoutingService();
  const [permission, request, refresh] = useCameraPermissions();
  const [error, setError] = useState<ScanError | null>(null);
  const locked = useRef(false);

  // İzin telefonun ayarlarından verilip dönülünce yeniden okunur.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh().catch(() => {});
    });
    return () => subscription.remove();
  }, [refresh]);

  const canAskAgain = permission?.canAskAgain ?? true;

  return {
    /** `null`: izin henüz okunmadı. */
    granted: permission?.granted ?? null,
    /** `false` ise telefon izin penceresi göstermez; izin yalnızca ayarlardan verilir. */
    canAskAgain,
    askPermission: () => {
      void (canAskAgain ? request() : Linking.openSettings()).catch(() => {});
    },
    error,
    scan: (text: string) => {
      if (locked.current) return;
      locked.current = true;
      try {
        const result = service.resolveQr(text);
        if (result.ok) onFound(result.route);
        else setError(result.error);
      } catch {
        setError('failed');
      }
    },
    cameraFailed: () => setError('camera'),
    retry: () => {
      locked.current = false;
      setError(null);
    },
  };
}

export type QrScanView = ReturnType<typeof useQrScan>;
