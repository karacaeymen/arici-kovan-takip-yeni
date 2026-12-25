import { systemClock } from '../../lib/clock';

import { createSubscriptionService, type SubscriptionService } from './SubscriptionService';
import { subscriptionStore } from './subscriptionStore';

// Abonelik servisinin gerçek bağımlılıklarla kurulduğu tek yer (TODO.md T6.1).
// RevenueCat paketi (react-native-purchases) henüz eklenmedi ve anahtar yok: `purchases` `null`
// verilir, servis `unavailable` + ücretsiz planla çalışır. Paket eklendiğinde SDK burada
// (yalnızca bu klasörde, lint kuralı) bağlanır ve anahtar `getConfig()`'ten okunur.

let service: SubscriptionService | undefined;

export function getSubscriptionService(): SubscriptionService {
  service ??= createSubscriptionService({
    purchases: null,
    apiKey: null,
    store: subscriptionStore,
    clock: systemClock,
  });
  return service;
}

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
