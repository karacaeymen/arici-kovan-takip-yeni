import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';

import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';
import { getConfig } from '../../lib/config';

import type { PurchasesGateway } from './purchases';
import { createQuotaLimitService, type QuotaLimitService } from './QuotaLimitService';
import { createSubscriptionService, type SubscriptionService } from './SubscriptionService';
import { subscriptionStore } from './subscriptionStore';

// Abonelik servisinin gerçek bağımlılıklarla kurulduğu tek yer (TODO.md T6.1). RevenueCat SDK'sı
// (react-native-purchases) yalnızca bu klasörden import edilir (lint kuralı). Anahtar platforma
// göre `getConfig()`'ten okunur; anahtar yoksa ya da web'deysek SDK hiç kurulmaz, servis
// `unavailable` + ücretsiz planla çalışır. Expo Go'da SDK "önizleme" modunda açılır; gerçek
// satın alma development build ister.

function platformApiKey(): string | null {
  const config = getConfig();
  if (Platform.OS === 'ios') return config.revenueCatIosKey ?? null;
  if (Platform.OS === 'android') return config.revenueCatAndroidKey ?? null;
  return null;
}

let service: SubscriptionService | undefined;

function createDefaultService(): SubscriptionService {
  const apiKey = platformApiKey();
  return createSubscriptionService({
    purchases: apiKey === null ? null : (Purchases satisfies PurchasesGateway),
    apiKey,
    store: subscriptionStore,
    clock: systemClock,
  });
}

export function getSubscriptionService(): SubscriptionService {
  service ??= createDefaultService();
  return service;
}

let quota: QuotaLimitService | undefined;

/**
 * Kovan sınırı (T6.2). Sınır K1 kararına kadar kapalıdır (`DEFAULT_FREE_HIVE_LIMIT = null`);
 * açılınca "Pro mu" bilgisi abonelik servisinden, kovan sayısı telefondaki veriden gelir.
 */
export function getQuotaLimitService(): QuotaLimitService {
  quota ??= createQuotaLimitService({
    countActiveHives: () => getRepositories(systemClock).hives.countActive(),
    isPro: () => getSubscriptionService().isPro(),
  });
  return quota;
}

export { bindSubscriptionToSession } from './subscriptionSession';
export {
  computeHiveQuota,
  DEFAULT_FREE_HIVE_LIMIT,
  type HiveQuota,
  type QuotaLimitService,
} from './QuotaLimitService';
export {
  PRO_ENTITLEMENT_ID,
  type ProStatusSource,
  type PurchaseOutcome,
  type RestoreOutcome,
  type SubscriptionPackage,
  type SubscriptionPeriod,
  type SubscriptionService,
} from './SubscriptionService';
export {
  type SubscriptionPlan,
  type SubscriptionSnapshot,
  type SubscriptionStatus,
} from './subscriptionStore';
