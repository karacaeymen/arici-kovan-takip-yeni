import { eq, inArray } from 'drizzle-orm';

import type { LocalDatabase } from '../db/client';
import { referenceCache } from '../db/schema';

// Referans içerik önbelleği (TODO.md T4.1): sunucudan indirilen referans tabloları telefonda
// saklanır; uygulama çevrimdışıyken bunlarla çalışır.

/** Önbellekteki tek öğe (`data`'nın alanları tabloya göre değişir; domain şemaları, T4.2). */
export interface CachedReferenceItem {
  code: string;
  sortOrder: number;
  data: Record<string, unknown>;
}

export function createReferenceCacheRepository(db: LocalDatabase) {
  const parseItems = (json: string): CachedReferenceItem[] =>
    JSON.parse(json) as CachedReferenceItem[];

  return {
    /** Önbellekteki tabloların sürümleri: `{ climate_profiles: 3, … }`. */
    getVersions(): Record<string, number> {
      const rows = db
        .select({ tableName: referenceCache.tableName, version: referenceCache.version })
        .from(referenceCache)
        .all();
      return Object.fromEntries(rows.map((row) => [row.tableName, row.version]));
    },

    /** Tablonun önbellekteki öğeleri; tablo hiç indirilmediyse boş liste. */
    getItems(tableName: string): CachedReferenceItem[] {
      const row = db
        .select({ items: referenceCache.items })
        .from(referenceCache)
        .where(eq(referenceCache.tableName, tableName))
        .get();
      return row ? parseItems(row.items) : [];
    },

    /** Tablonun yeni sürümünü kaydeder (varsa eskisinin yerine). */
    save(tableName: string, version: number, items: CachedReferenceItem[], fetchedAt: string) {
      const values = { tableName, version, items: JSON.stringify(items), fetchedAt };
      db.insert(referenceCache)
        .values(values)
        .onConflictDoUpdate({ target: referenceCache.tableName, set: values })
        .run();
    },

    /** Sunucuda artık olmayan tabloları önbellekten siler. */
    remove(tableNames: string[]): void {
      if (tableNames.length === 0) return;
      db.delete(referenceCache).where(inArray(referenceCache.tableName, tableNames)).run();
    },

    /** Tablonun canlı sorgusu (`useLiveQuery`); 0 ya da 1 satır, `items` JSON metni. */
    watch(tableName: string) {
      return db.select().from(referenceCache).where(eq(referenceCache.tableName, tableName));
    },

    parseItems,
  };
}

export type ReferenceCacheRepository = ReturnType<typeof createReferenceCacheRepository>;
