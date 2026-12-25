import type { PushPlatform, PushTokensClient } from '../../data/api/push-tokens.client';
import { SyncRequestError } from '../../data/api/sync.client';
import { reportError } from '../../lib/observability/report';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

// Push bildirim belirtecinin yaşam döngüsü (TODO.md T5.5). Belirteç telefonda alınır, sunucuya
// `push-tokens` Edge Function'ıyla kaydedilir. Oturum açılınca (ve her açılışta) kaydedilir,
// çıkıştan önce silinir. Bildirim izni burada istenmez: izin ilk açılışta, açıklamasıyla birlikte
// istenir (T1.8); izin yoksa kayıt yapılmaz. Hata kullanıcıyı engellemez; kayıt bir sonraki
// açılışta yeniden denenir. Çıkıştaki silme yapılamasa da sunucu, belirteci o telefonda giriş yapan
// sonraki hesaba taşır.

export interface PushNotificationsApi {
  getPermissionsAsync(): Promise<{ granted: boolean }>;
  getExpoPushTokenAsync(options: { projectId?: string }): Promise<{ data: string }>;
  /** Telefonun yerel belirteci değişince çağrılır; Expo belirteci yeniden alınır. */
  addPushTokenListener(listener: () => void): { remove(): void };
}

/** Oturum kaynağı (`AuthService`'in `getSnapshot`/`subscribe` kısmı). */
export interface SessionSource {
  getSnapshot(): { status: string; user: { id: string } | null };
  subscribe(
    listener: (snapshot: { status: string; user: { id: string } | null }) => void,
  ): () => void;
}

export interface PushNotificationServiceDeps {
  client: PushTokensClient;
  notifications: PushNotificationsApi;
  /** `Platform.OS`; iOS ve Android dışında push kaydı yapılmaz. */
  platform: string;
  /** EAS proje kimliği (`app.config.ts` → `extra.eas.projectId`); yoksa belirteç alınamaz. */
  projectId: string | undefined;
  /**
   * Bu çalıştırmada uzak bildirim (push) kullanılabilir mi. Android'de Expo Go'da `false`:
   * SDK 53'ten beri orada push yok ve `expo-notifications` belirteç dinleyicisi eklenirken
   * hata fırlatır. `false` iken dinleyici eklenmez, kayıt atlanır.
   */
  remotePushAvailable: boolean;
}

export type PushRegistration =
  | { status: 'registered'; token: string }
  | { status: 'skipped'; reason: 'signed_out' | 'permission_denied' | 'unsupported' }
  | { status: 'failed' };

/** Kullanıcı hatası olmayan sunucu ve sözleşme hataları bildirilir; bağlantı yokluğu bildirilmez. */
const REPORTED_KINDS = new Set(['server', 'invalid_response']);

const isPushPlatform = (platform: string): platform is PushPlatform =>
  platform === 'ios' || platform === 'android';

export function createPushNotificationService(deps: PushNotificationServiceDeps) {
  const supported = deps.remotePushAvailable && isPushPlatform(deps.platform);
  let session: SessionSource | undefined;
  let userId: string | null = null;
  /** Bu çalıştırmada sunucuya kaydedilen belirteç ve hesabı. */
  let registered: { userId: string; token: string } | null = null;
  /** Kayıt ve silme sırayla çalışır; çıkıştaki silme yarıştaki bir kaydı beklemiş olur. */
  let queue: Promise<unknown> = Promise.resolve();

  const enqueue = <T>(run: () => Promise<T>): Promise<T> => {
    const next = queue.then(run, run);
    queue = next.catch(() => {});
    return next;
  };

  const report = (error: unknown, operation: string) => {
    if (error instanceof SyncRequestError && !REPORTED_KINDS.has(error.kind)) return;
    reportError(error, { layer: 'service', feature: 'notifications', operation });
  };

  const fetchToken = async (): Promise<string | null> => {
    if (!deps.projectId) return null;
    try {
      return (await deps.notifications.getExpoPushTokenAsync({ projectId: deps.projectId })).data;
    } catch {
      // Simülatörde ya da Google Play hizmetleri olmayan telefonda belirteç alınamaz.
      return null;
    }
  };

  const register = (): Promise<PushRegistration> =>
    enqueue(async () => {
      const owner = userId;
      if (!owner) return { status: 'skipped', reason: 'signed_out' };
      if (!supported || !isPushPlatform(deps.platform)) {
        return { status: 'skipped', reason: 'unsupported' };
      }
      if (!(await deps.notifications.getPermissionsAsync()).granted) {
        return { status: 'skipped', reason: 'permission_denied' };
      }
      const token = await fetchToken();
      if (!token) return { status: 'skipped', reason: 'unsupported' };
      if (registered?.userId === owner && registered.token === token) {
        return { status: 'registered', token };
      }
      try {
        await deps.client.register(token, deps.platform);
      } catch (error) {
        report(error, 'register');
        return { status: 'failed' };
      }
      registered = { userId: owner, token };
      return { status: 'registered', token };
    });

  const onSession = (snapshot: { status: string; user: { id: string } | null }) => {
    const next = snapshot.status === 'signedIn' ? (snapshot.user?.id ?? null) : null;
    if (next === userId) return;
    userId = next;
    if (next) void register();
    else registered = null; // Oturum kapandı (ya da süresi doldu): silinecek bir kayıt kalmadı.
  };

  return withServiceErrors(
    {
      /** Oturum değişikliklerini ve belirteç yenilenmesini dinlemeye başlar. İkinci çağrı bir şey yapmaz. */
      start(source: SessionSource): void {
        if (session) return;
        session = source;
        source.subscribe(onSession);
        if (supported) {
          deps.notifications.addPushTokenListener(() => {
            registered = null;
            void register();
          });
        }
        onSession(source.getSnapshot());
      },

      /**
       * Telefonu oturumdaki hesaba kaydeder. Bildirim izni verildikten hemen sonra da çağrılır;
       * izin yoksa ya da oturum kapalıysa bir şey yapmaz. Hata fırlatmaz.
       */
      register,

      /** Çıkıştan önce belirteci hesaptan siler. Hata fırlatmaz; çıkışı uzun süre bekletmez. */
      unregister(): Promise<void> {
        return enqueue(async () => {
          const current = registered;
          if (!current) return;
          try {
            await deps.client.unregister(current.token);
          } catch (error) {
            report(error, 'unregister');
          }
          if (registered === current) registered = null;
        });
      },
    },
    { feature: 'notifications' },
  );
}

export type PushNotificationService = ReturnType<typeof createPushNotificationService>;
