import { createUserClient, type DbClient } from '../../_shared/db/client.ts';

/** `content_feedback` satırı (yazılan sütunlar). `user_id` ve `received_at` veritabanında dolar. */
export interface FeedbackRow {
  id: string;
  content_type: 'rule' | 'reference_item';
  content_key: string;
  reason: 'too_early' | 'too_late' | 'not_applicable' | 'other';
  comment: string | null;
  climate_profile_code: string | null;
  suggested_on: string | null;
  created_at: string;
}

export interface FeedbackRepository {
  /** Kaydı ekler; aynı `id` zaten varsa (tekrar gönderim) hiçbir şey yapmaz. */
  insert(row: FeedbackRow): Promise<void>;
}

/**
 * SQL çağrıları yalnızca buradadır. İstemci kullanıcının JWT'siyle çalışır: RLS kaydı kullanıcıya
 * bağlar (`user_id = auth.uid()`), başka biri adına ekleme yapılamaz.
 */
export function createFeedbackRepository(client: DbClient): FeedbackRepository {
  return {
    async insert(row) {
      const { error } = await client
        .from('content_feedback')
        .upsert(row, { onConflict: 'id', ignoreDuplicates: true });
      if (error) throw new Error(`content_feedback yazılamadı: ${error.message}`);
    },
  };
}

/** Kullanıcının `Authorization` başlığıyla çalışan repository. */
export function createUserFeedbackRepository(authorization: string): FeedbackRepository {
  return createFeedbackRepository(createUserClient(authorization));
}
