import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Gönderilmeyi bekleyen içerik geri bildirimleri (TODO.md T4.3). Geri bildirim önce buraya yazılır,
 * sonra `content-feedback` Edge Function'ına gönderilir; çevrimdışıyken burada bekler ve senkron
 * sonrası gönderilir. Senkron tablosu değildir: sunucudan geri inmez. `payload`, sunucuya giden
 * gövdenin JSON'udur (`ContentFeedbackPayload`). Sıra `enqueued_at`, sonra `id` ile belirlenir.
 */
export const contentFeedbackQueue = sqliteTable('content_feedback_queue', {
  id: text('id').primaryKey(),
  payload: text('payload').notNull(),
  enqueuedAt: text('enqueued_at').notNull(),
  attemptCount: integer('attempt_count').notNull().default(0),
  lastError: text('last_error'),
});

export type ContentFeedbackQueueRow = typeof contentFeedbackQueue.$inferSelect;
