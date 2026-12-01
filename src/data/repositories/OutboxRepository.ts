import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';

import type { LocalDatabase, LocalExecutor } from '../db/client';
import { outbox, type SyncTableName } from '../db/schema';

/** Sunucuya gönderilmeyi bekleyen bir değişiklik: `POST /sync/push` için `{ table, row }`. */
export interface OutboxChange {
  /** Kuyruktaki sıra numarası; gönderim bu sırayla yapılır. */
  id: number;
  table: SyncTableName;
  /** Satırın tamamı (camelCase; en az `id` ve `updatedAt`). */
  row: Record<string, unknown> & { id: string; updatedAt: string };
  enqueuedAt: string;
  attemptCount: number;
  lastError: string | null;
}

/**
 * Bir kaydın değişikliğini kuyruğa ekler. Diğer repository'ler bunu **kendi transaction'ları
 * içinde** çağırır; böylece kayıt ve kuyruk girdisi birlikte yazılır ya da birlikte geri alınır.
 * Aynı kaydın henüz gönderilmemiş eski girdisi silinir: sunucuya yalnızca son hali gider (LWW).
 */
export function enqueueChange(
  tx: LocalExecutor,
  table: SyncTableName,
  row: { id: string; updatedAt: string },
  enqueuedAt: string,
): void {
  discardChanges(tx, table, row.id);
  tx.insert(outbox)
    .values({ tableName: table, rowId: row.id, payload: JSON.stringify(row), enqueuedAt })
    .run();
}

/** Bir kaydın kuyruktaki bekleyen değişikliklerini siler (ör. sunucudan daha yeni hali geldiğinde). */
export function discardChanges(tx: LocalExecutor, table: SyncTableName, rowId: string): void {
  tx.delete(outbox)
    .where(and(eq(outbox.tableName, table), eq(outbox.rowId, rowId)))
    .run();
}

// Yerel değişiklik bildirimi: bir kayıt yazılıp kuyruğa alınınca (transaction bittikten sonra)
// dinleyicilere haber verilir; senkron motoru buna göre kısa bir beklemeyle gönderim yapar.
// Yalnızca kullanıcının yaptığı değişiklik bildirilir: sunucudan gelen satır (`applyRemote`) ve
// senkronun kendi işaretlemeleri (`markSent`/`markFailed`) bildirilmez, döngü oluşmaz.
type LocalChangeListener = () => void;
const localChangeListeners = new WeakMap<object, Set<LocalChangeListener>>();

/** Kayıt yazan repository'ler, transaction başarıyla bitince çağırır. */
export function notifyLocalChange(db: object): void {
  localChangeListeners.get(db)?.forEach((listener) => {
    try {
      listener();
    } catch {
      // Dinleyicideki hata kaydı geri almamalı.
    }
  });
}

/** Senkron motorunun (T1.6) kuyruğu okuduğu ve işaretlediği repository. */
export function createOutboxRepository(db: LocalDatabase) {
  return {
    /** Kuyruğun başındaki en fazla `limit` değişikliği, eklenme sırasıyla döndürür. */
    peek(limit = 100): OutboxChange[] {
      return db
        .select()
        .from(outbox)
        .orderBy(asc(outbox.id))
        .limit(limit)
        .all()
        .map((entry) => ({
          id: entry.id,
          table: entry.tableName,
          row: JSON.parse(entry.payload) as OutboxChange['row'],
          enqueuedAt: entry.enqueuedAt,
          attemptCount: entry.attemptCount,
          lastError: entry.lastError,
        }));
    },

    /** Sunucunun kabul ettiği (ya da kalıcı olarak reddettiği) değişiklikleri kuyruktan çıkarır. */
    markSent(ids: number[]): void {
      if (ids.length === 0) return;
      db.delete(outbox).where(inArray(outbox.id, ids)).run();
    },

    /** Gönderilemeyen değişikliklerin deneme sayısını artırır ve son hatayı yazar. */
    markFailed(ids: number[], error: string): void {
      if (ids.length === 0) return;
      db.update(outbox)
        .set({ attemptCount: sql`${outbox.attemptCount} + 1`, lastError: error })
        .where(inArray(outbox.id, ids))
        .run();
    },

    /** Bekleyen değişiklik sayısı. */
    count(): number {
      return db.select({ value: count() }).from(outbox).get()?.value ?? 0;
    },

    /** Yerel bir kayıt yazılıp kuyruğa alınınca çağrılır; dönen fonksiyon dinlemeyi bırakır. */
    onLocalChange(listener: LocalChangeListener): () => void {
      const listeners = localChangeListeners.get(db) ?? new Set<LocalChangeListener>();
      localChangeListeners.set(db, listeners);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /** Bekleyen değişikliklerin canlı sorgusu (senkron durum göstergesi için, T1.9). */
    watchPending() {
      return db.select().from(outbox).orderBy(asc(outbox.id));
    },
  };
}

export type OutboxRepository = ReturnType<typeof createOutboxRepository>;
