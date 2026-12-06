import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Referans içerik önbelleği (TODO.md T4.1): sunucudaki her referans tablosunun (iklim profilleri,
 * nektar akışları, ilaç ürünleri…) son indirilen sürümü ve içeriği. Senkronlanmaz; yalnızca
 * sunucudan okunur. `items`, `[{ code, sortOrder, data }]` biçiminde JSON'dur; alanları domain
 * şemaları doğrular (T4.2).
 */
export const referenceCache = sqliteTable('reference_cache', {
  tableName: text('table_name').primaryKey(),
  version: integer('version').notNull(),
  items: text('items').notNull(),
  fetchedAt: text('fetched_at').notNull(),
});

export type ReferenceCacheRow = typeof referenceCache.$inferSelect;
export type NewReferenceCacheRow = typeof referenceCache.$inferInsert;
