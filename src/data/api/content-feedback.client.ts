import { z } from 'zod';

import type { ContentFeedbackPayload } from '../../domain/reference/content-feedback';
import { getSupabaseClient } from '../supabase/client';

import { type FunctionsInvoker, SyncRequestError, toSyncError } from './sync.client';

// `content-feedback` Edge Function'ının istemcisi (TODO.md T4.3). Hatalar senkronla aynı
// sınıflandırmayla (`SyncRequestError.kind`) döner. Sunucu kaydı kalıcı olarak reddederse
// (400 geçersiz gövde, 422 ileri tarih) `isPermanentFeedbackRejection` true olur: tekrar
// göndermek sonucu değiştirmez.

const responseSchema = z.object({ id: z.string() });

export interface ContentFeedbackClient {
  /** Geri bildirimi gönderir. Aynı `id` ile tekrar gönderim de başarılı sayılır. */
  send(payload: ContentFeedbackPayload): Promise<void>;
}

const REQUEST_TIMEOUT_MS = 30_000;

export function createContentFeedbackClient(functions: FunctionsInvoker): ContentFeedbackClient {
  return {
    async send(payload) {
      let response: { data: unknown; error: unknown };
      try {
        response = await functions.invoke('content-feedback', {
          method: 'POST',
          body: { ...payload },
          timeout: REQUEST_TIMEOUT_MS,
        });
      } catch (error) {
        throw toSyncError(error);
      }
      if (response.error) throw toSyncError(response.error);
      const parsed = responseSchema.safeParse(response.data);
      if (!parsed.success || parsed.data.id !== payload.id) {
        throw new SyncRequestError(
          'invalid_response',
          'content-feedback: yanıt sözleşmeye uymuyor',
        );
      }
    },
  };
}

/** Sunucu geri bildirimi kalıcı olarak reddetti mi (400, 422)? */
export function isPermanentFeedbackRejection(error: unknown): boolean {
  return (
    error instanceof SyncRequestError &&
    error.kind === 'server' &&
    (error.status === 400 || error.status === 422)
  );
}

let client: ContentFeedbackClient | undefined;

/** Uygulamanın Supabase istemcisiyle çalışan geri bildirim istemcisi. */
export function getContentFeedbackClient(): ContentFeedbackClient {
  client ??= createContentFeedbackClient(getSupabaseClient().functions);
  return client;
}
