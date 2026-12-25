import type { LocalDatabase } from '../db/client';
import {
  apiaries,
  businesses,
  contentFeedbackQueue,
  feedings,
  harvests,
  hives,
  inspections,
  outbox,
  queens,
  relocations,
  syncState,
  tasks,
  treatments,
} from '../db/schema';

// Telefondaki kullanıcı verisinin tamamı (TODO.md T1.7 eki). Aynı telefonda başka bir hesapla
// giriş yapılınca önceki hesabın kayıtları, gönderilmeyi bekleyen değişiklikleri ve senkron
// imleci silinir; yeni hesabın verisi ilk senkronda sunucudan baştan iner.

/**
 * Kullanıcıya ait yerel tablolar: senkronlanan kayıtlar, outbox, senkron imleci ve gönderilmeyi
 * bekleyen içerik geri bildirimleri (T4.3; başka hesabın adına gönderilmesin diye). Herkese ortak
 * içerik (ör. referans içerik önbelleği) burada yer almaz; hesap değişince silinmez.
 */
export const USER_TABLES = [
  businesses,
  apiaries,
  hives,
  queens,
  inspections,
  treatments,
  feedings,
  harvests,
  relocations,
  tasks,
  outbox,
  syncState,
  contentFeedbackQueue,
] as const;

export function createLocalDataRepository(db: LocalDatabase) {
  return {
    /** Tüm kullanıcı tablolarını tek transaction'da boşaltır; yarıda kalırsa hiçbiri silinmez. */
    wipeAll(): void {
      db.transaction((tx) => {
        for (const table of USER_TABLES) tx.delete(table).run();
      });
    },
  };
}

export type LocalDataRepository = ReturnType<typeof createLocalDataRepository>;
