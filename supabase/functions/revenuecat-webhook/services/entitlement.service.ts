import { type Clock, systemClock } from '../../_shared/clock.ts';
import {
  createEntitlementRepository,
  type EntitlementRepository,
  type EntitlementRow,
} from '../repositories/entitlement.repository.ts';
import { getWebhookAuthorization } from '../providers/webhook-secret.provider.ts';

/** RevenueCat webhook olayının kullandığımız alanları (https://www.revenuecat.com/docs/integrations/webhooks). */
export interface RevenueCatEvent {
  id: string;
  type: string;
  event_timestamp_ms: number;
  app_user_id?: string | null;
  original_app_user_id?: string | null;
  aliases?: string[] | null;
  entitlement_ids?: string[] | null;
  /** Eski alan; `entitlement_ids` yoksa okunur. */
  entitlement_id?: string | null;
  expiration_at_ms?: number | null;
  product_id?: string | null;
  store?: string | null;
  environment?: string | null;
  transferred_from?: string[] | null;
  transferred_to?: string[] | null;
}

export type IgnoreReason =
  'test' | 'unsupported_type' | 'no_entitlements' | 'unknown_user' | 'stale';

export type EntitlementOutcome =
  | { kind: 'applied'; userId: string; entitlementIds: string[] }
  | { kind: 'transferred'; to: string; entitlementIds: string[] }
  | { kind: 'ignored'; reason: IgnoreReason };

export type AuthorizationResult = 'ok' | 'unauthorized' | 'not_configured';

export interface EntitlementService {
  /** İsteğin `Authorization` başlığı RevenueCat'te tanımlanan değerle aynı mı? */
  authorize(header: string | undefined): AuthorizationResult;
  handleEvent(event: RevenueCatEvent): Promise<EntitlementOutcome>;
}

/** Gizli değeri sabit sürede karşılaştırır (zamanlamadan tahmin edilemesin). */
export function safeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

/** Hak durumunu değiştiren olaylar. Diğerleri (deneyler, sanal para, fatura...) yok sayılır. */
const ENTITLEMENT_EVENTS = new Set([
  'INITIAL_PURCHASE',
  'RENEWAL',
  'CANCELLATION',
  'UNCANCELLATION',
  'NON_RENEWING_PURCHASE',
  'SUBSCRIPTION_PAUSED',
  'EXPIRATION',
  'BILLING_ISSUE',
  'PRODUCT_CHANGE',
  'SUBSCRIPTION_EXTENDED',
  'TEMPORARY_ENTITLEMENT_GRANT',
  'REFUND_REVERSED',
]);

/** Bitiş zamanı boş gelirse hakkı sonlandıran olaylar (ör. ömür boyu ürünün iadesi). */
const ENDING_EVENTS = new Set(['EXPIRATION', 'CANCELLATION']);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Uygulama RevenueCat'e Supabase kullanıcı kimliğiyle giriş yapar (T6.1). Olaydaki kimliklerden
 * ilk UUID olan alınır; anonim RevenueCat kimlikleri (`$RCAnonymousID:...`) eşleşmez.
 */
export function resolveUserId(event: RevenueCatEvent): string | null {
  const candidates = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])];
  const match = candidates.find((id): id is string => typeof id === 'string' && UUID.test(id));
  return match?.toLowerCase() ?? null;
}

/**
 * RevenueCat olaylarını `entitlements` tablosuna işler. Kurallar:
 * - Hak, olaydaki bitiş zamanına (`expiration_at_ms`) göre geçerlidir; süresi geçmiş hak Pro değildir.
 * - Teslim "en az bir kez" yapılır: aynı olay yeniden gelirse ya da daha eski bir olay geç gelirse
 *   uygulanmaz (`last_event_at`). Böylece tekrar deneme ve sıra karışıklığı durumu bozmaz.
 * - Bilinmeyen kullanıcı, test ve ilgisiz olaylar yok sayılır (RevenueCat 200 alır, tekrar denemez).
 */
export function createEntitlementService(deps: {
  repository: EntitlementRepository;
  /** Beklenen `Authorization` değeri; tanımlı değilse hiçbir istek kabul edilmez. */
  expectedAuthorization: () => string | undefined;
  clock?: Clock;
}): EntitlementService {
  const clock = deps.clock ?? systemClock;
  const { repository } = deps;

  async function transfer(event: RevenueCatEvent): Promise<EntitlementOutcome> {
    const to = (event.transferred_to ?? []).find((id) => UUID.test(id))?.toLowerCase();
    const from = (event.transferred_from ?? [])
      .filter((id) => UUID.test(id))
      .map((id) => id.toLowerCase())
      .filter((id) => id !== to);
    if (!to) {
      for (const userId of from) await repository.deleteForUser(userId);
      return { kind: 'ignored', reason: 'unknown_user' };
    }
    const moved: EntitlementRow[] = [];
    for (const userId of from) moved.push(...(await repository.listForUser(userId)));
    const eventAt = new Date(event.event_timestamp_ms).toISOString();
    const rows = moved.map((row) => ({
      ...row,
      user_id: to,
      last_event_id: event.id,
      last_event_at: eventAt,
      updated_at: clock.now().toISOString(),
    }));
    if ((await repository.upsert(rows)) === 'unknown_user') {
      return { kind: 'ignored', reason: 'unknown_user' };
    }
    for (const userId of from) await repository.deleteForUser(userId);
    return { kind: 'transferred', to, entitlementIds: rows.map((row) => row.entitlement_id) };
  }

  return {
    authorize(header) {
      const expected = deps.expectedAuthorization();
      if (!expected) return 'not_configured';
      return safeEqual(header ?? '', expected) ? 'ok' : 'unauthorized';
    },
    async handleEvent(event) {
      if (event.type === 'TEST') return { kind: 'ignored', reason: 'test' };
      if (event.type === 'TRANSFER') return await transfer(event);
      if (!ENTITLEMENT_EVENTS.has(event.type)) {
        return { kind: 'ignored', reason: 'unsupported_type' };
      }

      const entitlementIds = [
        ...new Set(event.entitlement_ids ?? (event.entitlement_id ? [event.entitlement_id] : [])),
      ];
      if (entitlementIds.length === 0) return { kind: 'ignored', reason: 'no_entitlements' };
      const userId = resolveUserId(event);
      if (!userId) return { kind: 'ignored', reason: 'unknown_user' };

      const eventAt = event.event_timestamp_ms;
      const existing = new Map(
        (await repository.listForUser(userId)).map((row) => [row.entitlement_id, row]),
      );
      const fresh = entitlementIds.filter((id) => {
        const row = existing.get(id);
        return !row || (row.last_event_id !== event.id && Date.parse(row.last_event_at) <= eventAt);
      });
      if (fresh.length === 0) return { kind: 'ignored', reason: 'stale' };

      const expiresAt = event.expiration_at_ms ?? (ENDING_EVENTS.has(event.type) ? eventAt : null);
      const rows: EntitlementRow[] = fresh.map((entitlementId) => ({
        user_id: userId,
        entitlement_id: entitlementId,
        expires_at: expiresAt === null ? null : new Date(expiresAt).toISOString(),
        product_id: event.product_id ?? null,
        store: event.store ?? null,
        environment:
          event.environment === 'SANDBOX' || event.environment === 'PRODUCTION'
            ? event.environment
            : null,
        last_event_id: event.id,
        last_event_at: new Date(eventAt).toISOString(),
        updated_at: clock.now().toISOString(),
      }));
      if ((await repository.upsert(rows)) === 'unknown_user') {
        return { kind: 'ignored', reason: 'unknown_user' };
      }
      return { kind: 'applied', userId, entitlementIds: fresh };
    },
  };
}

/** Gerçek bağımlılıklarla kurulan servis (route bunu kullanır). */
export function createDefaultEntitlementService(): EntitlementService {
  return createEntitlementService({
    repository: createEntitlementRepository(),
    expectedAuthorization: getWebhookAuthorization,
  });
}
