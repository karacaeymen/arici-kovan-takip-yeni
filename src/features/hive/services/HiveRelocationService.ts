import type { ApiaryRepository } from '../../../data/repositories/ApiaryRepository';
import type { BusinessRepository } from '../../../data/repositories/BusinessRepository';
import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import type { RelocationRepository } from '../../../data/repositories/RelocationRepository';
import type { Hive } from '../../../domain/entities/hive';
import { relocationSchema } from '../../../domain/entities/relocation';
import type { Clock } from '../../../lib/clock';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// Kovan taşıma (TODO.md T2.6): tek ve toplu taşıma aynı yoldan geçer. Hedef arılıkta zaten olan
// kovanlar atlanır; geri kalanların taşıma kaydı ve arılık güncellemesi tek transaction'dadır
// (`RelocationRepository.relocate`): biri yazılamazsa hiçbiri taşınmaz.

export interface RelocationErrors {
  /** `required`: hedef seçilmedi · `same`: seçilen kovanların hepsi zaten hedefte. */
  target?: 'required' | 'same';
  notes?: 'too_long';
}

export type RelocationResult =
  { ok: true; moved: number; skipped: number } | { ok: false; errors: RelocationErrors };

export interface HiveRelocationServiceDeps {
  hives: Pick<HiveRepository, 'watchByBusiness'>;
  apiaries: Pick<ApiaryRepository, 'watchByBusiness'>;
  businesses: Pick<BusinessRepository, 'watchByOwner'>;
  relocations: Pick<RelocationRepository, 'relocate'>;
  createId: () => string;
  clock: Clock;
}

export function createHiveRelocationService(deps: HiveRelocationServiceDeps) {
  // Canlı sorgular sarılmaz (bkz. ApiaryService): `useLiveQuery` sorgu bilgisine ihtiyaç duyar.
  const queries = {
    /** Kullanıcının işletmesi. */
    watchBusinesses: (ownerId: string) => deps.businesses.watchByOwner(ownerId),
    /** İşletmenin kovanları (taşınacaklar bunların içinden seçilir). */
    watchHives: (businessId: string) => deps.hives.watchByBusiness(businessId),
    /** İşletmenin arılıkları: taşıma hedefleri. */
    watchApiaries: (businessId: string) => deps.apiaries.watchByBusiness(businessId),
  };

  const commands = withServiceErrors(
    {
      /** Kovanları hedef arılığa taşır; hedefte olanlar atlanır. */
      relocate(hives: readonly Hive[], toApiaryId: string | null, notes: string): RelocationResult {
        const errors: RelocationErrors = {};
        if (!toApiaryId) errors.target = 'required';
        const target = toApiaryId ?? '';
        const moving = hives.filter((hive) => hive.apiaryId !== target);
        if (toApiaryId && moving.length === 0) errors.target = 'same';

        const now = deps.clock.now().toISOString();
        const moves = moving.map((hive) => {
          const parsed = relocationSchema.safeParse({
            id: deps.createId(),
            businessId: hive.businessId,
            hiveId: hive.id,
            fromApiaryId: hive.apiaryId,
            toApiaryId: target,
            movedAt: now,
            notes,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          });
          if (parsed.success) return parsed.data;
          for (const issue of parsed.error.issues) {
            const field = issue.path[0];
            if (field === 'notes' && issue.code === 'too_big') errors.notes = 'too_long';
            else if (field !== 'toApiaryId' || toApiaryId) {
              throw new Error(`Taşıma doğrulanamadı: ${String(field)} (${issue.code})`);
            }
          }
          return null;
        });
        if (Object.keys(errors).length > 0) return { ok: false, errors };

        deps.relocations.relocate(
          moves.flatMap((move) => {
            if (move === null) return [];
            const { createdAt: _c, updatedAt: _u, deletedAt: _d, ...record } = move;
            return [record];
          }),
        );
        return { ok: true, moved: moving.length, skipped: hives.length - moving.length };
      },
    },
    { feature: 'hive' },
  );

  return { ...queries, ...commands };
}

export type HiveRelocationService = ReturnType<typeof createHiveRelocationService>;
