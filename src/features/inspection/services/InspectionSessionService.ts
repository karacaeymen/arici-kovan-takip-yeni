import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import type { InspectionRepository } from '../../../data/repositories/InspectionRepository';
import type { Hive } from '../../../domain/entities/hive';
import type { Inspection } from '../../../domain/entities/inspection';
import { varroaLevel, varroaRatePercent } from '../../../domain/inspection/varroa-rate';
import type { Clock } from '../../../lib/clock';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

import type { InspectionSession, InspectionSessionStore } from './inspectionSessionStore';

// Toplu denetim oturumu (TODO.md T3.2): arılıktaki aktif kovanlar numara sırasıyla gezilir; her
// kovan denetlenir ya da atlanır, QR ile istenen kovana geçilebilir. Oturumun durumu bileşende değil
// `inspectionSessionStore`'dadır; uygulama kapanıp açılınca kaldığı kovandan sürer.

export interface InspectionSessionServiceDeps {
  store: InspectionSessionStore;
  hives: Pick<HiveRepository, 'listByApiary' | 'getById'>;
  inspections: Pick<InspectionRepository, 'getById'>;
  createId: () => string;
  clock: Clock;
}

export type StartSessionResult =
  { ok: true; session: InspectionSession } | { ok: false; error: 'no_hives' };

export type GoToResult = { ok: true } | { ok: false; error: 'no_session' | 'not_in_session' };

export interface SessionProgress {
  total: number;
  /** Denetlenen ya da atlanan kovan sayısı. */
  done: number;
  inspected: number;
  skipped: number;
  /** Şu anki kovanın sırası (1'den). */
  position: number;
}

export type SummaryRow =
  | {
      hive: Hive;
      status: 'inspected';
      inspection: Inspection | null;
      /** Örnekli sayımdan yüz arıdaki akar; hesaplanamıyorsa `null`. */
      varroaRate: number | null;
      /** Kraliçesiz ya da varroa yüksek. */
      needsAttention: boolean;
    }
  | { hive: Hive; status: 'skipped' | 'pending' };

export function createInspectionSessionService(deps: InspectionSessionServiceDeps) {
  const { store } = deps;
  const now = () => deps.clock.now().toISOString();

  const update = (change: (session: InspectionSession) => InspectionSession) => {
    const session = store.get();
    if (session) store.save(change(session));
  };

  /** Şu anki kovandan sonraki (sonda başa dönerek) ilk bekleyen kovan; hepsi bittiyse `null`. */
  const nextPending = (session: InspectionSession, results = session.results) => {
    const start = session.hiveIds.indexOf(session.currentHiveId);
    for (let step = 1; step <= session.hiveIds.length; step += 1) {
      const id = session.hiveIds[(start + step) % session.hiveIds.length]!;
      if (!results[id]) return id;
    }
    return null;
  };

  const move = (offset: number) =>
    update((session) => {
      const index = session.hiveIds.indexOf(session.currentHiveId) + offset;
      const id = session.hiveIds[index];
      return id ? { ...session, currentHiveId: id } : session;
    });

  /** Kovan sonucu yazılır, bekleyen bir sonraki kovana geçilir (yoksa yerinde kalınır). */
  const settle = (hiveId: string, result: InspectionSession['results'][string]) =>
    update((session) => {
      const results = { ...session.results, [hiveId]: result };
      const next = hiveId === session.currentHiveId ? nextPending(session, results) : null;
      return { ...session, results, currentHiveId: next ?? session.currentHiveId };
    });

  const queries = {
    getActive: () => store.get(),
    subscribe: (listener: () => void) => store.subscribe(listener),
    progress(session: InspectionSession): SessionProgress {
      const values = Object.values(session.results);
      const inspected = values.filter((result) => result.status === 'inspected').length;
      return {
        total: session.hiveIds.length,
        done: values.length,
        inspected,
        skipped: values.length - inspected,
        position: session.hiveIds.indexOf(session.currentHiveId) + 1,
      };
    },
    /** Oturumdaki kovanlar sırasıyla ve sonuçlarıyla; silinen kovanlar atlanır. */
    summary(session: InspectionSession): SummaryRow[] {
      return session.hiveIds.flatMap((id): SummaryRow[] => {
        const hive = deps.hives.getById(id);
        if (!hive) return [];
        const result = session.results[id];
        if (!result) return [{ hive, status: 'pending' }];
        if (result.status === 'skipped') return [{ hive, status: 'skipped' }];
        const inspection = deps.inspections.getById(result.inspectionId) ?? null;
        const varroaRate = inspection
          ? varroaRatePercent(inspection.varroaMiteCount, inspection.varroaSampleSize)
          : null;
        const needsAttention =
          inspection?.queenStatus === 'queenless' ||
          (varroaRate !== null && varroaLevel(varroaRate) === 'high');
        return [{ hive, status: 'inspected', inspection, varroaRate, needsAttention }];
      });
    },
    getHive: (hiveId: string) => deps.hives.getById(hiveId) ?? null,
  };

  const commands = withServiceErrors(
    {
      /**
       * Arılık için oturum açar. Bu arılığın bitmemiş oturumu varsa o sürer; başka bir arılığın
       * oturumu varsa yenisiyle değiştirilir (kaydedilen denetimler yerinde kalır).
       */
      start(apiaryId: string): StartSessionResult {
        const current = store.get();
        if (current && current.apiaryId === apiaryId && current.finishedAt === null) {
          return { ok: true, session: current };
        }
        const hives = deps.hives.listByApiary(apiaryId).filter((hive) => hive.status === 'active');
        const first = hives[0];
        if (!first) return { ok: false, error: 'no_hives' };
        const session: InspectionSession = {
          id: deps.createId(),
          businessId: first.businessId,
          apiaryId,
          hiveIds: hives.map((hive) => hive.id),
          currentHiveId: first.id,
          results: {},
          startedAt: now(),
          finishedAt: null,
        };
        store.save(session);
        return { ok: true, session };
      },
      /** QR ile ya da listeden istenen kovana geçer. */
      goTo(hiveId: string): GoToResult {
        const session = store.get();
        if (!session) return { ok: false, error: 'no_session' };
        if (!session.hiveIds.includes(hiveId)) return { ok: false, error: 'not_in_session' };
        store.save({ ...session, currentHiveId: hiveId, finishedAt: null });
        return { ok: true };
      },
      next: () => move(1),
      previous: () => move(-1),
      /** Şu anki kovanı atlar. */
      skip() {
        const session = store.get();
        if (session) settle(session.currentHiveId, { status: 'skipped' });
      },
      /** Kaydedilen denetimi oturuma işler ve sıradaki kovana geçer. */
      recordInspection(hiveId: string, inspectionId: string) {
        settle(hiveId, { status: 'inspected', inspectionId });
      },
      /** Özete geçerken çağrılır; oturum özet okunana kadar saklanır. */
      finish() {
        update((session) => ({ ...session, finishedAt: session.finishedAt ?? now() }));
      },
      /** Özetten sonra oturumu siler. */
      close() {
        store.clear();
      },
    },
    { feature: 'inspection' },
  );

  return { ...queries, ...commands };
}

export type InspectionSessionService = ReturnType<typeof createInspectionSessionService>;
