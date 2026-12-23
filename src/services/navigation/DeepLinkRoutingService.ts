import type { BusinessRepository } from '../../data/repositories/BusinessRepository';
import type { HiveRepository } from '../../data/repositories/HiveRepository';
import { parseQrPayload } from '../../domain/hive/qr-payload';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

// Okunan QR'dan açılacak ekrana (TODO.md T2.8). Kameradan bağımsızdır: metni alır, kovanın bu
// kullanıcının işletmesinde kayıtlı olduğunu doğrular. Çevrimdışı çalışır (yerel veritabanı).

// Kovan detayı (T3.6) gelince hedef yalnızca burada değişir.
const HIVE_PATHNAME = '/hives/[id]/queen' as const;

export interface QrRoute {
  pathname: typeof HIVE_PATHNAME;
  params: { id: string };
}

/** `unknown`: uygulamanın etiketi değil. `not_found`: kovan bu işletmenin kayıtlarında yok. */
export type QrRouteError = 'unknown' | 'not_found';

export type QrRouteResult = { ok: true; route: QrRoute } | { ok: false; error: QrRouteError };

export interface DeepLinkRoutingServiceDeps {
  hives: Pick<HiveRepository, 'getById'>;
  businesses: Pick<BusinessRepository, 'listByOwner'>;
  /** Oturumdaki kullanıcı; oturum yoksa `null`. */
  getOwnerId: () => string | null;
}

export function createDeepLinkRoutingService(deps: DeepLinkRoutingServiceDeps) {
  return withServiceErrors(
    {
      resolveQr(text: string): QrRouteResult {
        const target = parseQrPayload(text);
        if (target.kind === 'unknown') return { ok: false, error: 'unknown' };
        const ownerId = deps.getOwnerId();
        const hive = deps.hives.getById(target.hiveId);
        const owned =
          ownerId !== null &&
          deps.businesses.listByOwner(ownerId).some((business) => business.id === hive?.businessId);
        if (!hive || !owned) return { ok: false, error: 'not_found' };
        return { ok: true, route: { pathname: HIVE_PATHNAME, params: { id: hive.id } } };
      },
    },
    { feature: 'navigation' },
  );
}

export type DeepLinkRoutingService = ReturnType<typeof createDeepLinkRoutingService>;
