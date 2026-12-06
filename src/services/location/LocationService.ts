import { withServiceErrors } from '../../lib/observability/withServiceErrors';

// Konum izni ve koordinat alma (TODO.md T2.1). Ekrandan bağımsızdır; telefonun konum modülü
// (expo-location) dışarıdan verilir, testlerde sahtesi kullanılır. Beklenen sonuçlar (izin yok,
// konum kapalı, zaman aşımı) hata fırlatmaz, sonuç olarak döner: bunlar Sentry'ye gitmez.

export type LocationPermissionStatus = 'granted' | 'denied' | 'undetermined';

export interface LocationPermission {
  status: LocationPermissionStatus;
  /** `false` ise telefon artık izin penceresi göstermez; izin yalnızca ayarlardan verilir. */
  canAskAgain: boolean;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
  /** Metre cinsinden tahmini sapma; telefon vermezse `null`. */
  accuracyMeters: number | null;
}

export type LocateFailure = 'permission_denied' | 'services_disabled' | 'timeout' | 'unavailable';

export type LocateResult =
  | { ok: true; coordinates: Coordinates; permission: LocationPermission }
  | { ok: false; reason: LocateFailure; permission: LocationPermission };

interface PermissionResponse {
  status: string;
  canAskAgain: boolean;
}

/** expo-location'ın kullanılan kısmı. */
export interface LocationProvider {
  getForegroundPermissionsAsync(): Promise<PermissionResponse>;
  requestForegroundPermissionsAsync(): Promise<PermissionResponse>;
  hasServicesEnabledAsync(): Promise<boolean>;
  getCurrentPositionAsync(options: { accuracy: number }): Promise<{
    coords: { latitude: number; longitude: number; accuracy: number | null };
  }>;
}

export interface LocationServiceDeps {
  location: LocationProvider;
  /** expo-location `Accuracy.Balanced`: arılık için ~100 m yeterli, pil ve süre dostu. */
  accuracy: number;
  /** Telefonun ayarlar sayfasını açar (izin kalıcı reddedildiyse). */
  openSettings: () => Promise<void>;
  /** Konum bu sürede gelmezse `timeout` döner. */
  timeoutMs?: number;
}

export const LOCATE_TIMEOUT_MS = 20_000;
/** Kaydedilen koordinatın ondalık basamağı (~1 m); fazlası anlamsız hassasiyettir. */
export const COORDINATE_DECIMALS = 5;

const roundCoordinate = (value: number) => Number(value.toFixed(COORDINATE_DECIMALS));

function toPermission(response: PermissionResponse): LocationPermission {
  const status: LocationPermissionStatus =
    response.status === 'granted' || response.status === 'denied'
      ? response.status
      : 'undetermined';
  return { status, canAskAgain: response.canAskAgain };
}

const TIMEOUT = Symbol('timeout');

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | typeof TIMEOUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMEOUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMEOUT), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function createLocationService(deps: LocationServiceDeps) {
  const timeoutMs = deps.timeoutMs ?? LOCATE_TIMEOUT_MS;

  async function readPosition(permission: LocationPermission): Promise<LocateResult> {
    if (!(await deps.location.hasServicesEnabledAsync())) {
      return { ok: false, reason: 'services_disabled', permission };
    }
    try {
      const position = await withTimeout(
        deps.location.getCurrentPositionAsync({ accuracy: deps.accuracy }),
        timeoutMs,
      );
      if (position === TIMEOUT) return { ok: false, reason: 'timeout', permission };
      const { latitude, longitude, accuracy } = position.coords;
      return {
        ok: true,
        permission,
        coordinates: {
          latitude: roundCoordinate(latitude),
          longitude: roundCoordinate(longitude),
          accuracyMeters: accuracy === null ? null : Math.round(accuracy),
        },
      };
    } catch {
      // Telefon konumu veremedi (GPS sinyali yok, ayar uyumsuz). Kullanıcı elle girebilir.
      return { ok: false, reason: 'unavailable', permission };
    }
  }

  return withServiceErrors(
    {
      /** Şu anki izin durumu; izin penceresi açmaz. */
      async getPermission(): Promise<LocationPermission> {
        return toPermission(await deps.location.getForegroundPermissionsAsync());
      },

      /**
       * Konumu alır. İzin yoksa önce telefonun izin penceresini açar (açık rıza bileşeni bundan
       * önce gösterilmiş olmalı). İzin reddedilirse `permission_denied` döner; elle giriş yapılır.
       */
      async locate(): Promise<LocateResult> {
        let permission = toPermission(await deps.location.getForegroundPermissionsAsync());
        if (permission.status !== 'granted' && permission.canAskAgain) {
          permission = toPermission(await deps.location.requestForegroundPermissionsAsync());
        }
        if (permission.status !== 'granted') {
          return { ok: false, reason: 'permission_denied', permission };
        }
        return readPosition(permission);
      },

      openSettings: () => deps.openSettings(),
    },
    { feature: 'location' },
  );
}

export type LocationService = ReturnType<typeof createLocationService>;
