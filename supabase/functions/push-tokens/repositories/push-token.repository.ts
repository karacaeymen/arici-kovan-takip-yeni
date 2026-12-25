import { createUserClient, type DbClient } from '../../_shared/db/client.ts';

export interface PushTokenRepository {
  /** `register_push_token`: belirteç çağıran kullanıcıya bağlanır, son görülme anı yenilenir. */
  register(token: string, platform: string): Promise<void>;
  /** Kullanıcının belirtecini siler (RLS: yalnızca kendi satırları); silinen satır sayısını döner. */
  remove(token: string): Promise<number>;
}

/**
 * SQL çağrıları yalnızca buradadır. İstemci kullanıcının JWT'siyle çalışır, RLS geçerlidir;
 * `user_id` istekten değil, veritabanında `auth.uid()`'den gelir.
 */
export function createPushTokenRepository(client: DbClient): PushTokenRepository {
  return {
    async register(token, platform) {
      const { error } = await client.rpc('register_push_token', {
        p_token: token,
        p_platform: platform,
      });
      if (error) throw new Error(`register_push_token başarısız: ${error.message}`);
    },
    async remove(token) {
      const { data, error } = await client
        .from('push_tokens')
        .delete()
        .eq('token', token)
        .select('token');
      if (error) throw new Error(`push_tokens silinemedi: ${error.message}`);
      return data?.length ?? 0;
    },
  };
}

/** Kullanıcının `Authorization` başlığıyla çalışan repository. */
export function createUserPushTokenRepository(authorization: string): PushTokenRepository {
  return createPushTokenRepository(createUserClient(authorization));
}
