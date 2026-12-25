// Abonelik durumunun reaktif deposu (TODO.md T6.1). Tek kaynak budur: `SubscriptionService`
// yazar; arayüz (`useSubscriptionStatus`, T6.3) ve kota servisi (`QuotaLimitService`, T6.2)
// yalnızca okur. Fiyat ya da metin tutmaz; fiyat mağazadan gelir, metin arayüzün (i18n) işidir.

/**
 * - `loading`: mağazadan ilk durum bekleniyor (bu sırada plan `free` sayılır).
 * - `ready`: durum mağazadan okundu.
 * - `unavailable`: satın alma bu kurulumda yok (anahtar verilmemiş, web, ya da SDK kurulamadı);
 *   uygulama ücretsiz planla çalışır.
 * - `error`: son okuma başarısız; son bilinen plan korunur.
 */
export type SubscriptionStatus = 'loading' | 'ready' | 'unavailable' | 'error';

export type SubscriptionPlan = 'free' | 'pro';

export interface SubscriptionSnapshot {
  status: SubscriptionStatus;
  plan: SubscriptionPlan;
  /** Pro'nun biteceği ya da yenileneceği zaman (ISO); ömür boyu ya da ücretsizse `null`. */
  expiresAt: string | null;
  /** Dönem sonunda kendiliğinden yenilenecek mi (iptal edilmişse `false`). */
  willRenew: boolean;
  /** Mağazadaki abonelik yönetim sayfası (iptal için); yoksa `null`. */
  managementUrl: string | null;
}

export const INITIAL_SUBSCRIPTION_SNAPSHOT: SubscriptionSnapshot = {
  status: 'loading',
  plan: 'free',
  expiresAt: null,
  willRenew: false,
  managementUrl: null,
};

export type SubscriptionListener = (snapshot: SubscriptionSnapshot) => void;

export interface SubscriptionStore {
  /** Anlık durum. Değişmediği sürece aynı nesne döner (`useSyncExternalStore` bunu bekler). */
  getSnapshot(): SubscriptionSnapshot;
  /** Her değişiklikte çağrılır; dönen fonksiyon aboneliği kaldırır. */
  subscribe(listener: SubscriptionListener): () => void;
  update(patch: Partial<SubscriptionSnapshot>): void;
}

export function createSubscriptionStore(
  initial: Partial<SubscriptionSnapshot> = {},
): SubscriptionStore {
  let snapshot: SubscriptionSnapshot = { ...INITIAL_SUBSCRIPTION_SNAPSHOT, ...initial };
  const listeners = new Set<SubscriptionListener>();

  return {
    getSnapshot: () => snapshot,

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    update(patch) {
      const keys = Object.keys(patch) as (keyof SubscriptionSnapshot)[];
      if (keys.every((key) => patch[key] === snapshot[key])) return;
      snapshot = { ...snapshot, ...patch };
      listeners.forEach((listener) => listener(snapshot));
    },
  };
}

/** Uygulamanın abonelik durumu (tek örnek). */
export const subscriptionStore = createSubscriptionStore();
