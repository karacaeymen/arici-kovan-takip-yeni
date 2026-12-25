import { createServiceClient, type DbClient } from '../../_shared/db/client.ts';

export interface PushTokenRow {
  token: string;
  userId: string;
}

export interface PushTokenRepository {
  /** Verilen kullanıcıların bütün belirteçleri. */
  listForUsers(userIds: readonly string[]): Promise<PushTokenRow[]>;
  /** Expo'nun "kayıtlı değil" dediği belirteçleri siler. */
  deleteTokens(tokens: readonly string[]): Promise<void>;
}

/** `in (...)` listesi bu boyda parçalanır (URL uzunluğu). */
export const IN_CHUNK = 200;

/**
 * SQL çağrıları yalnızca buradadır. `push_tokens` kullanıcılara yalnızca kendi satırını gösterir
 * (RLS); cron bütün kullanıcıların belirteçlerine ihtiyaç duyduğu için istemci service_role ile
 * çalışır (docs/SECURITY.md §2).
 */
export function createPushTokenRepository(
  client: DbClient = createServiceClient(),
): PushTokenRepository {
  return {
    async listForUsers(userIds) {
      const out: PushTokenRow[] = [];
      for (const ids of chunk(userIds, IN_CHUNK)) {
        const { data, error } = await client
          .from('push_tokens')
          .select('token, user_id')
          .in('user_id', ids);
        if (error) throw new Error(`push_tokens okunamadı: ${error.message}`);
        for (const row of (data ?? []) as { token: string; user_id: string }[]) {
          out.push({ token: row.token, userId: row.user_id });
        }
      }
      return out;
    },
    async deleteTokens(tokens) {
      for (const part of chunk(tokens, IN_CHUNK)) {
        const { error } = await client.from('push_tokens').delete().in('token', part);
        if (error) throw new Error(`push_tokens silinemedi: ${error.message}`);
      }
    },
  };
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
