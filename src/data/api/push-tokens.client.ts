import { getSupabaseClient } from '../supabase/client';

import { toSyncError } from './sync.client';

// `push-tokens` Edge Function'ının istemcisi (TODO.md T5.5). Hatalar senkronla aynı
// sınıflandırmayla (`SyncRequestError.kind`) döner: network / unauthorized / server / …

export type PushPlatform = 'ios' | 'android';

/** Supabase istemcisinin `functions` bölümünün kullandığımız kısmı (testlerde sahtesi verilir). */
export interface PushFunctionsInvoker {
  invoke(
    name: string,
    options: { method: 'POST' | 'DELETE'; body?: Record<string, unknown>; timeout?: number },
  ): Promise<{ data: unknown; error: unknown }>;
}

export interface PushTokensClient {
  /** Belirteci oturumdaki hesaba kaydeder (tekrar çağrılabilir). */
  register(token: string, platform: PushPlatform): Promise<void>;
  /** Belirteci hesaptan siler; kayıt yoksa da başarılıdır. */
  unregister(token: string): Promise<void>;
}

/** Kayıt arka planda olur; çıkışta silme kullanıcıyı bekletmesin diye kısa tutulur. */
const REGISTER_TIMEOUT_MS = 15_000;
const UNREGISTER_TIMEOUT_MS = 5_000;

export function createPushTokensClient(functions: PushFunctionsInvoker): PushTokensClient {
  const call = async (
    name: string,
    method: 'POST' | 'DELETE',
    timeout: number,
    body?: Record<string, unknown>,
  ): Promise<void> => {
    let response: { data: unknown; error: unknown };
    try {
      response = await functions.invoke(name, { method, body, timeout });
    } catch (error) {
      throw toSyncError(error);
    }
    if (response.error) throw toSyncError(response.error);
  };

  return {
    register: (token, platform) =>
      call('push-tokens', 'POST', REGISTER_TIMEOUT_MS, { token, platform }),
    unregister: (token) =>
      call(`push-tokens/${encodeURIComponent(token)}`, 'DELETE', UNREGISTER_TIMEOUT_MS),
  };
}

let client: PushTokensClient | undefined;

/** Uygulamanın Supabase istemcisiyle çalışan push belirteci istemcisi. */
export function getPushTokensClient(): PushTokensClient {
  client ??= createPushTokensClient(getSupabaseClient().functions);
  return client;
}
