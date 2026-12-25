import type { Clock } from '../../lib/clock';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

import {
  PURCHASES_ERROR_CODE,
  type CustomerInfoListener,
  type PurchasesCustomerInfo,
  type PurchasesErrorShape,
  type PurchasesGateway,
  type PurchasesPackage,
} from './purchases';
import type { SubscriptionSnapshot, SubscriptionStore } from './subscriptionStore';

// Satın alma ve abonelik durumu (TODO.md T6.1). RevenueCat SDK'sı yalnızca bu klasörden kullanılır
// (lint kuralı); servis onu `PurchasesGateway` arayüzüyle alır. Anahtar yoksa ya da SDK
// kurulamıyorsa `purchases` `null` gelir: durum `unavailable`, plan `free` olur ve uygulama
// ücretsiz planla çalışır. Fiyat koda yazılmaz; mağazadan (offering) gelir.
// Beklenen sonuçlar (kullanıcı vazgeçti, ödeme onay bekliyor, satın alma yok) hata fırlatmaz,
// sonuç olarak döner; yalnızca gerçek hatalar Sentry'ye gider.

/** RevenueCat panelindeki Pro yetkisinin (entitlement) kimliği. */
export const PRO_ENTITLEMENT_ID = 'pro';

/** Kota servisinin (T6.2) ihtiyaç duyduğu tek bilgi: kullanıcı Pro mu. */
export interface ProStatusSource {
  isPro(): boolean;
  /** Pro durumu değişebileceğinde çağrılır; dönen fonksiyon aboneliği kaldırır. */
  subscribe(listener: () => void): () => void;
}

export type SubscriptionPeriod = 'monthly' | 'annual' | 'lifetime' | 'other';

/** Paywall'da gösterilecek bir paket. Fiyat metni mağazanın biçimlendirdiği haliyle gelir. */
export interface SubscriptionPackage {
  id: string;
  period: SubscriptionPeriod;
  productId: string;
  priceText: string;
  price: number;
  currencyCode: string;
}

export type PurchaseOutcome = 'purchased' | 'cancelled' | 'pending' | 'unavailable' | 'not_found';
export type RestoreOutcome = 'restored' | 'nothing_to_restore' | 'unavailable';

export interface SubscriptionServiceDeps {
  /** SDK; bu kurulumda satın alma yoksa `null`. */
  purchases: PurchasesGateway | null;
  /** Platformun RevenueCat açık (public) SDK anahtarı; yoksa `null`. */
  apiKey: string | null;
  store: SubscriptionStore;
  clock: Clock;
}

const PERIOD_BY_TYPE: Record<string, SubscriptionPeriod> = {
  MONTHLY: 'monthly',
  ANNUAL: 'annual',
  LIFETIME: 'lifetime',
};

function isExpected(error: unknown, code: string): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const shape = error as PurchasesErrorShape;
  if (code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED && shape.userCancelled === true) return true;
  return shape.code === code;
}

export function createSubscriptionService({
  purchases,
  apiKey,
  store,
  clock,
}: SubscriptionServiceDeps) {
  const sdk = purchases !== null && apiKey !== null && apiKey !== '' ? purchases : null;
  let started = false;
  let packages = new Map<string, PurchasesPackage>();

  /** Mağazadan gelen bilgiyi depoya yazar; süresi geçmiş yetki Pro sayılmaz (çevrimdışı önbellek). */
  function apply(info: PurchasesCustomerInfo): SubscriptionSnapshot {
    const pro = info.entitlements.active[PRO_ENTITLEMENT_ID];
    const expired =
      pro?.expirationDate != null &&
      new Date(pro.expirationDate).getTime() <= clock.now().getTime();
    const active = pro !== undefined && pro.isActive && !expired;
    store.update({
      status: 'ready',
      plan: active ? 'pro' : 'free',
      expiresAt: active ? pro.expirationDate : null,
      willRenew: active ? pro.willRenew : false,
      managementUrl: info.managementURL,
    });
    return store.getSnapshot();
  }

  const onCustomerInfo: CustomerInfoListener = (info) => {
    apply(info);
  };

  async function refreshOrMarkError(read: () => Promise<PurchasesCustomerInfo>): Promise<void> {
    try {
      apply(await read());
    } catch (error) {
      store.update({ status: 'error' });
      throw error;
    }
  }

  const service = {
    getSnapshot: (): SubscriptionSnapshot => store.getSnapshot(),
    subscribe: (listener: () => void): (() => void) => store.subscribe(listener),

    /** Satın alma bu kurulumda var mı (anahtar ve SDK). Yoksa paywall satın alma göstermez. */
    isAvailable: (): boolean => sdk !== null,

    /** Pro yetkisi şu an geçerli mi. Durum okunamadıysa son bilinen plan kullanılır. */
    isPro(): boolean {
      const { plan, expiresAt } = store.getSnapshot();
      if (plan !== 'pro') return false;
      return expiresAt === null || new Date(expiresAt).getTime() > clock.now().getTime();
    },

    /**
     * SDK'yı bir kez kurar ve ilk durumu okur. Oturum varsa kullanıcının kimliğiyle kurulur;
     * böylece satın alma hesaba (ve webhook'la sunucudaki yetkiye, T6.2) bağlanır.
     */
    async start(appUserId: string | null): Promise<void> {
      if (sdk === null) {
        store.update({ status: 'unavailable', plan: 'free', expiresAt: null, willRenew: false });
        return;
      }
      if (started) return;
      started = true;
      if (!(await sdk.isConfigured()))
        sdk.configure({ apiKey: apiKey ?? '', appUserID: appUserId });
      sdk.addCustomerInfoUpdateListener(onCustomerInfo);
      await refreshOrMarkError(() => sdk.getCustomerInfo());
    },

    /** Dinleyiciyi kaldırır (testler ve uygulama kapanışı). */
    stop(): void {
      if (sdk === null || !started) return;
      sdk.removeCustomerInfoUpdateListener(onCustomerInfo);
      started = false;
    },

    /** Girişten sonra satın almaları bu hesaba bağlar. */
    async identify(userId: string): Promise<void> {
      if (sdk === null || !started) return;
      await refreshOrMarkError(async () => (await sdk.logIn(userId)).customerInfo);
    },

    /** Çıkışta ya da hesap silmede: SDK anonim kullanıcıya döner, plan ücretsize iner. */
    async reset(): Promise<void> {
      packages = new Map();
      if (sdk === null || !started) {
        store.update({ plan: 'free', expiresAt: null, willRenew: false, managementUrl: null });
        return;
      }
      if (await sdk.isAnonymous()) {
        store.update({ plan: 'free', expiresAt: null, willRenew: false, managementUrl: null });
        return;
      }
      await refreshOrMarkError(() => sdk.logOut());
    },

    /** Mağazadaki güncel paketler (paywall). Satın alma yoksa boş liste. */
    async getPackages(): Promise<SubscriptionPackage[]> {
      if (sdk === null) return [];
      const offering = (await sdk.getOfferings()).current;
      const available = offering?.availablePackages ?? [];
      packages = new Map(available.map((pkg) => [pkg.identifier, pkg]));
      return available.map((pkg) => ({
        id: pkg.identifier,
        period: PERIOD_BY_TYPE[pkg.packageType] ?? 'other',
        productId: pkg.product.identifier,
        priceText: pkg.product.priceString,
        price: pkg.product.price,
        currencyCode: pkg.product.currencyCode,
      }));
    },

    /** `getPackages`'ten dönen bir paketi satın alır. */
    async purchase(packageId: string): Promise<PurchaseOutcome> {
      if (sdk === null) return 'unavailable';
      const pkg = packages.get(packageId);
      if (pkg === undefined) return 'not_found';
      try {
        const { customerInfo } = await sdk.purchasePackage(pkg);
        return apply(customerInfo).plan === 'pro' ? 'purchased' : 'pending';
      } catch (error) {
        if (isExpected(error, PURCHASES_ERROR_CODE.PURCHASE_CANCELLED)) return 'cancelled';
        if (isExpected(error, PURCHASES_ERROR_CODE.PAYMENT_PENDING)) return 'pending';
        throw error;
      }
    },

    /** Mağazadaki önceki satın almaları bu hesaba geri yükler. */
    async restore(): Promise<RestoreOutcome> {
      if (sdk === null) return 'unavailable';
      await refreshOrMarkError(() => sdk.restorePurchases());
      return store.getSnapshot().plan === 'pro' ? 'restored' : 'nothing_to_restore';
    },

    /** Mağazadan durumu yeniden okur (ör. uygulama öne gelince). */
    async refresh(): Promise<void> {
      if (sdk === null || !started) return;
      await refreshOrMarkError(() => sdk.getCustomerInfo());
    },
  };

  return withServiceErrors(service, { feature: 'subscription' });
}

export type SubscriptionService = ReturnType<typeof createSubscriptionService>;
