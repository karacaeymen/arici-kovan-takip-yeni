import { createServiceClient, type DbClient } from '../../_shared/db/client.ts';

/** `entitlements` satırı (TODO.md T6.2). Zamanlar ISO 8601. */
export interface EntitlementRow {
  user_id: string;
  entitlement_id: string;
  expires_at: string | null;
  product_id: string | null;
  store: string | null;
  environment: 'SANDBOX' | 'PRODUCTION' | null;
  last_event_id: string;
  last_event_at: string;
  updated_at: string;
}

export type UpsertResult = 'ok' | 'unknown_user';

export interface EntitlementRepository {
  /** Kullanıcının bütün hakları. */
  listForUser(userId: string): Promise<EntitlementRow[]>;
  /** Satırları ekler ya da günceller. Kullanıcı Auth'ta yoksa hiçbir şey yazmadan `unknown_user`. */
  upsert(rows: EntitlementRow[]): Promise<UpsertResult>;
  /** Kullanıcının bütün haklarını siler (RevenueCat aktarımı, TRANSFER). */
  deleteForUser(userId: string): Promise<void>;
}

/**
 * SQL çağrıları yalnızca buradadır. RevenueCat bildirimi kullanıcı oturumu taşımadığından istemci
 * service_role ile çalışır ve yalnızca `entitlements` tablosuna dokunur (docs/SECURITY.md §2).
 */
export function createEntitlementRepository(
  client: DbClient = createServiceClient(),
): EntitlementRepository {
  return {
    async listForUser(userId) {
      const { data, error } = await client.from('entitlements').select('*').eq('user_id', userId);
      if (error) throw new Error(`entitlements okunamadı: ${error.message}`);
      return (data ?? []) as EntitlementRow[];
    },
    async upsert(rows) {
      if (rows.length === 0) return 'ok';
      const { error } = await client
        .from('entitlements')
        .upsert(rows, { onConflict: 'user_id,entitlement_id' });
      if (!error) return 'ok';
      // Yabancı anahtar: bu kimlikte Auth kullanıcısı yok (silinmiş ya da başka bir uygulamanın).
      if (error.code === '23503') return 'unknown_user';
      throw new Error(`entitlements yazılamadı: ${error.message}`);
    },
    async deleteForUser(userId) {
      const { error } = await client.from('entitlements').delete().eq('user_id', userId);
      if (error) throw new Error(`entitlements silinemedi: ${error.message}`);
    },
  };
}
