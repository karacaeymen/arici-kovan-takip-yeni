import { asc, count, eq, sql } from 'drizzle-orm';

import type { LocalDatabase } from '../db/client';
import { contentFeedbackQueue } from '../db/schema';

// Gönderilmeyi bekleyen içerik geri bildirimleri (TODO.md T4.3). Senkron outbox'ından ayrıdır:
// geri bildirim senkron tablosu değildir, `content-feedback` Edge Function'ına tek tek gider.

/** Kuyruktaki bir geri bildirim; `payload` sunucuya giden gövdedir. */
export interface QueuedFeedback<T = Record<string, unknown>> {
  id: string;
  payload: T;
  enqueuedAt: string;
  attemptCount: number;
  lastError: string | null;
}

export function createContentFeedbackQueueRepository(db: LocalDatabase) {
  return {
    /** Geri bildirimi kuyruğa ekler. Aynı kimlik zaten kuyruktaysa hiçbir şey yapmaz. */
    enqueue(payload: { id: string } & Record<string, unknown>, enqueuedAt: string): void {
      db.insert(contentFeedbackQueue)
        .values({ id: payload.id, payload: JSON.stringify(payload), enqueuedAt })
        .onConflictDoNothing({ target: contentFeedbackQueue.id })
        .run();
    },

    /** Kuyruğun başındaki en fazla `limit` geri bildirim, eklenme sırasıyla. */
    peek<T = Record<string, unknown>>(limit = 50): QueuedFeedback<T>[] {
      return db
        .select()
        .from(contentFeedbackQueue)
        .orderBy(asc(contentFeedbackQueue.enqueuedAt), asc(contentFeedbackQueue.id))
        .limit(limit)
        .all()
        .map((row) => ({
          id: row.id,
          payload: JSON.parse(row.payload) as T,
          enqueuedAt: row.enqueuedAt,
          attemptCount: row.attemptCount,
          lastError: row.lastError,
        }));
    },

    /** Gönderilen (ya da sunucunun kalıcı olarak reddettiği) geri bildirimi kuyruktan siler. */
    remove(id: string): void {
      db.delete(contentFeedbackQueue).where(eq(contentFeedbackQueue.id, id)).run();
    },

    /** Başarısız denemeyi kaydeder: deneme sayısı bir artar, son hata yazılır. */
    markFailed(id: string, error: string): void {
      db.update(contentFeedbackQueue)
        .set({ attemptCount: sql`${contentFeedbackQueue.attemptCount} + 1`, lastError: error })
        .where(eq(contentFeedbackQueue.id, id))
        .run();
    },

    /** Kuyrukta bekleyen geri bildirim sayısı. */
    count(): number {
      return db.select({ value: count() }).from(contentFeedbackQueue).get()?.value ?? 0;
    },
  };
}

export type ContentFeedbackQueueRepository = ReturnType<
  typeof createContentFeedbackQueueRepository
>;
