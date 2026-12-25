import { z } from 'zod';

import { getSupabaseClient } from '../supabase/client';

import { type FunctionsInvoker, SyncRequestError, toSyncError } from './sync.client';

// `delete-account` Edge Function'ının istemcisi (TODO.md T6.5). Hatalar senkronla aynı
// sınıflandırmayla (`SyncRequestError.kind`) döner: network / unauthorized / server / …

const responseSchema = z.object({ deleted: z.literal(true) });

export interface DeleteAccountClient {
  /** Oturumdaki kullanıcının hesabını ve sunucudaki bütün verisini kalıcı olarak siler. */
  deleteAccount(): Promise<void>;
}

const REQUEST_TIMEOUT_MS = 30_000;

export function createDeleteAccountClient(functions: FunctionsInvoker): DeleteAccountClient {
  return {
    async deleteAccount() {
      let response: { data: unknown; error: unknown };
      try {
        response = await functions.invoke('delete-account', {
          method: 'POST',
          body: { confirm: true },
          timeout: REQUEST_TIMEOUT_MS,
        });
      } catch (error) {
        throw toSyncError(error);
      }
      if (response.error) throw toSyncError(response.error);
      if (!responseSchema.safeParse(response.data).success) {
        throw new SyncRequestError('invalid_response', 'delete-account: yanıt sözleşmeye uymuyor');
      }
    },
  };
}

let client: DeleteAccountClient | undefined;

/** Uygulamanın Supabase istemcisiyle çalışan hesap silme istemcisi. */
export function getDeleteAccountClient(): DeleteAccountClient {
  client ??= createDeleteAccountClient(getSupabaseClient().functions);
  return client;
}
