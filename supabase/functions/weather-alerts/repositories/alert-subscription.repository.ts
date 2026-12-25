import { createServiceClient, type DbClient } from '../../_shared/db/client.ts';

/** Uyarı alabilecek bir arılık: konumu var, kendisi ve işletmesi silinmemiş. */
export interface AlertSubscription {
  apiaryId: string;
  apiaryName: string;
  latitude: number;
  longitude: number;
  /** İşletmenin sahibi; bildirim onun belirteçlerine gider. */
  userId: string;
}

export interface AlertSubscriptionRepository {
  /** Bütün kullanıcıların konumlu arılıkları, kimlik sırasıyla. */
  listAll(): Promise<AlertSubscription[]>;
}

/** Bir sayfada okunan satır (PostgREST varsayılan üst sınırı 1000). */
export const PAGE_SIZE = 1000;

interface Row {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  businesses: { owner_id: string } | null;
}

/**
 * SQL çağrıları yalnızca buradadır. Cron isteğinde kullanıcı oturumu yoktur; bütün kullanıcıların
 * arılıkları okunacağı için istemci service_role ile çalışır (docs/SECURITY.md §2). Yalnızca
 * uyarı için gereken sütunlar okunur: arılığın kimliği, adı, konumu ve işletme sahibi.
 */
export function createAlertSubscriptionRepository(
  client: DbClient = createServiceClient(),
): AlertSubscriptionRepository {
  return {
    async listAll() {
      const out: AlertSubscription[] = [];
      for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await client
          .from('apiaries')
          .select('id, name, latitude, longitude, businesses!inner(owner_id)')
          .is('deleted_at', null)
          .not('latitude', 'is', null)
          .is('businesses.deleted_at', null)
          .order('id')
          .range(from, from + PAGE_SIZE - 1);
        if (error) throw new Error(`apiaries okunamadı: ${error.message}`);
        const rows = (data ?? []) as unknown as Row[];
        for (const row of rows) {
          if (!row.businesses) continue;
          out.push({
            apiaryId: row.id,
            apiaryName: row.name,
            latitude: row.latitude,
            longitude: row.longitude,
            userId: row.businesses.owner_id,
          });
        }
        if (rows.length < PAGE_SIZE) return out;
      }
    },
  };
}
