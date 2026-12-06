import { z } from 'zod';

import { getSupabaseClient } from '../supabase/client';

import { type FunctionsInvoker, SyncRequestError, toSyncError } from './sync.client';

// `reference-content` Edge Function'ının istemcisi (TODO.md T4.1). Hatalar senkronla aynı
// sınıflandırmayla (`SyncRequestError.kind`) döner: network / unauthorized / server / …

const manifestSchema = z.object({
  tables: z.array(
    z.object({
      name: z.string().min(1),
      version: z.number().int().nonnegative(),
      updatedAt: z.string(),
    }),
  ),
});
export type ReferenceManifestEntry = z.infer<typeof manifestSchema>['tables'][number];

const itemSchema = z.object({
  code: z.string().min(1),
  sortOrder: z.number().int(),
  data: z.record(z.string(), z.unknown()),
});
export type ReferenceItem = z.infer<typeof itemSchema>;

const contentSchema = z.object({
  table: z.string().min(1),
  version: z.number().int().nonnegative(),
  items: z.array(itemSchema),
});
export type ReferenceTableContent = z.infer<typeof contentSchema>;

export interface ReferenceContentClient {
  /** Sunucudaki referans tabloları ve sürümleri. */
  getManifest(): Promise<ReferenceManifestEntry[]>;
  /** Tek tablonun sürümü ve bütün içeriği. Tablo yoksa `null`. */
  getTable(name: string): Promise<ReferenceTableContent | null>;
}

const REQUEST_TIMEOUT_MS = 30_000;

export function createReferenceContentClient(functions: FunctionsInvoker): ReferenceContentClient {
  const get = async (path: string): Promise<unknown> => {
    let response: { data: unknown; error: unknown };
    try {
      response = await functions.invoke(`reference-content/${path}`, {
        method: 'GET',
        timeout: REQUEST_TIMEOUT_MS,
      });
    } catch (error) {
      throw toSyncError(error);
    }
    if (response.error) throw toSyncError(response.error);
    return response.data;
  };

  const parse = <T>(schema: z.ZodType<T>, data: unknown, operation: string): T => {
    const result = schema.safeParse(data);
    if (!result.success) {
      throw new SyncRequestError('invalid_response', `${operation}: yanıt sözleşmeye uymuyor`);
    }
    return result.data;
  };

  return {
    async getManifest() {
      return parse(manifestSchema, await get('manifest'), 'manifest').tables;
    },

    async getTable(name) {
      try {
        const content = parse(contentSchema, await get(encodeURIComponent(name)), name);
        if (content.table !== name) {
          throw new SyncRequestError('invalid_response', `${name}: başka bir tablo döndü`);
        }
        return content;
      } catch (error) {
        if (error instanceof SyncRequestError && error.status === 404) return null;
        throw error;
      }
    },
  };
}

let client: ReferenceContentClient | undefined;

/** Uygulamanın Supabase istemcisiyle çalışan referans içerik istemcisi. */
export function getReferenceContentClient(): ReferenceContentClient {
  client ??= createReferenceContentClient(getSupabaseClient().functions);
  return client;
}
