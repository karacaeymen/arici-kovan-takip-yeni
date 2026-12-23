import { and, desc, eq, isNull } from 'drizzle-orm';

import type { Hive } from '../../domain/entities/hive';
import type { Relocation } from '../../domain/entities/relocation';
import type { LocalDatabase } from '../db/client';
import { hives, relocations } from '../db/schema';

import { enqueueChange, notifyLocalChange } from './OutboxRepository';
import {
  createSyncedRepository,
  nextStamp,
  type NewRecord,
  type RepositoryClock,
} from './syncedRepository';

export function createRelocationRepository(db: LocalDatabase, clock: RepositoryClock) {
  const base = createSyncedRepository<Relocation>(db, clock, {
    tableName: 'relocations',
    table: relocations,
  });
  return {
    ...base,
    /** Kovanın kayıtları, en yeniden eskiye (taşıma zamanı). */
    watchByHive: (hiveId: string) =>
      base.query(eq(relocations.hiveId, hiveId), [
        desc(relocations.movedAt),
        desc(relocations.createdAt),
      ]),
    listByHive: (hiveId: string) =>
      base
        .query(eq(relocations.hiveId, hiveId), [
          desc(relocations.movedAt),
          desc(relocations.createdAt),
        ])
        .all(),

    /**
     * Kovanları taşır (T2.6): her taşıma kaydı eklenir ve kovanın arılığı hedefe güncellenir.
     * Hepsi **tek transaction'dadır**: bir kovan bulunamaz ya da kayıt yazılamazsa hiçbir kovan
     * taşınmaz. Kovan ve taşıma kaydı birlikte kuyruğa alınır.
     */
    relocate(moves: readonly NewRecord<Relocation>[]): Relocation[] {
      if (moves.length === 0) return [];
      const now = nextStamp(clock);
      const records: Relocation[] = [];
      db.transaction((tx) => {
        for (const move of moves) {
          const hive = tx
            .select()
            .from(hives)
            .where(and(eq(hives.id, move.hiveId), isNull(hives.deletedAt)))
            .get() as Hive | undefined;
          if (hive === undefined) throw new Error(`hives kaydı bulunamadı: ${move.hiveId}`);
          if (hive.apiaryId !== move.fromApiaryId) {
            throw new Error(`Kovan başka arılıkta: ${move.hiveId}`);
          }
          const moved: Hive = {
            ...hive,
            apiaryId: move.toApiaryId,
            updatedAt: nextStamp(clock, hive.updatedAt),
          };
          tx.update(hives).set(moved).where(eq(hives.id, hive.id)).run();
          enqueueChange(tx, 'hives', moved, moved.updatedAt);
          const record: Relocation = { ...move, createdAt: now, updatedAt: now, deletedAt: null };
          tx.insert(relocations).values(record).run();
          enqueueChange(tx, 'relocations', record, record.updatedAt);
          records.push(record);
        }
      });
      notifyLocalChange(db);
      return records;
    },
  };
}

export type RelocationRepository = ReturnType<typeof createRelocationRepository>;
