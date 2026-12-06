import { useCallback, useEffect, useState } from 'react';

import {
  type Coordinates,
  getLocationService,
  type LocateFailure,
  type LocationPermission,
} from '../../../services/location';

export type LocateOutcome =
  { ok: true; coordinates: Coordinates } | { ok: false; reason: LocateFailure };

/**
 * Arılık formunun konum kısmı (TODO.md T2.1): izin durumu, konumu alma ve başarısızlık nedeni.
 * İzin verilmemişse ekran önce açık rıza bileşenini (`LocationConsentModal`) gösterir; kullanıcı
 * kabul edince `locate()` telefonun izin penceresini açar. Reddedilirse konum elle girilir.
 */
export function useLocationPermission() {
  const service = getLocationService();
  const [permission, setPermission] = useState<LocationPermission | null>(null);
  const [locating, setLocating] = useState(false);
  const [failure, setFailure] = useState<LocateFailure | null>(null);

  useEffect(() => {
    let active = true;
    void service
      .getPermission()
      .then((value) => {
        if (active) setPermission(value);
      })
      .catch(() => {
        // Okunamazsa izin sorulmamış sayılır; rıza bileşeni gösterilir.
        if (active) setPermission({ status: 'undetermined', canAskAgain: true });
      });
    return () => {
      active = false;
    };
  }, [service]);

  /** Konumu alır; başarısızsa `failure` da dolar. */
  const locate = useCallback(async (): Promise<LocateOutcome> => {
    setLocating(true);
    setFailure(null);
    try {
      const result = await service.locate();
      setPermission(result.permission);
      if (result.ok) return { ok: true, coordinates: result.coordinates };
      setFailure(result.reason);
      return { ok: false, reason: result.reason };
    } catch {
      setFailure('unavailable');
      return { ok: false, reason: 'unavailable' };
    } finally {
      setLocating(false);
    }
  }, [service]);

  const openSettings = useCallback(() => {
    void service.openSettings().catch(() => {});
  }, [service]);

  const clearFailure = useCallback(() => setFailure(null), []);

  return {
    /** `null`: henüz okunmadı. */
    permission,
    /** İzin zaten varsa rıza bileşeni gösterilmeden doğrudan konum alınır. */
    granted: permission?.status === 'granted',
    /** `false` ise telefon izin penceresi göstermez; yalnızca ayarlardan açılır. */
    canAskAgain: permission?.canAskAgain ?? true,
    locating,
    failure,
    locate,
    openSettings,
    clearFailure,
  };
}
