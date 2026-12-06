import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import { createReferenceContentClient } from './reference-content.client';
import type { FunctionsInvoker } from './sync.client';
import { SyncRequestError } from './sync.client';

// Telefondaki güvenli depo Node'da yok; Supabase istemcisi yüklenirken sahtesi kullanılır.
jest.mock('expo-secure-store', () => ({}));

function setup(responses: Record<string, { data?: unknown; error?: unknown }>) {
  const invoke = jest.fn<
    ReturnType<FunctionsInvoker['invoke']>,
    Parameters<FunctionsInvoker['invoke']>
  >(async (name) => {
    const response = responses[name] ?? {};
    return { data: response.data ?? null, error: response.error ?? null };
  });
  return { invoke, client: createReferenceContentClient({ invoke }) };
}

const manifest = {
  tables: [{ name: 'climate_profiles', version: 3, updatedAt: '2026-12-03T10:00:00+00:00' }],
};
const content = {
  table: 'climate_profiles',
  version: 3,
  items: [{ code: 'ege', sortOrder: 1, data: { name: 'Ege' } }],
};

describe('referans içerik istemcisi', () => {
  it('manifesti GET reference-content/manifest ile ister', async () => {
    const { invoke, client } = setup({ 'reference-content/manifest': { data: manifest } });

    await expect(client.getManifest()).resolves.toEqual(manifest.tables);
    expect(invoke).toHaveBeenCalledWith('reference-content/manifest', {
      method: 'GET',
      timeout: 30_000,
    });
  });

  it('tabloyu adıyla ister', async () => {
    const { client } = setup({ 'reference-content/climate_profiles': { data: content } });
    await expect(client.getTable('climate_profiles')).resolves.toEqual(content);
  });

  it('olmayan tablo (404) için null döner', async () => {
    const { client } = setup({
      'reference-content/nectar_flows': {
        error: new FunctionsHttpError(new Response(null, { status: 404 })),
      },
    });
    await expect(client.getTable('nectar_flows')).resolves.toBeNull();
  });

  it('istenenden başka bir tablo dönerse invalid_response verir', async () => {
    const { client } = setup({
      'reference-content/nectar_flows': { data: content },
    });
    await expect(client.getTable('nectar_flows')).rejects.toMatchObject({
      kind: 'invalid_response',
    });
  });

  it('sözleşmeye uymayan yanıtta invalid_response verir', async () => {
    const { client } = setup({
      'reference-content/manifest': { data: { tables: [{ name: 'x', version: -1 }] } },
      'reference-content/climate_profiles': { data: { ...content, items: [{ code: '' }] } },
    });
    await expect(client.getManifest()).rejects.toMatchObject({ kind: 'invalid_response' });
    await expect(client.getTable('climate_profiles')).rejects.toMatchObject({
      kind: 'invalid_response',
    });
  });

  it('bağlantı ve sunucu hatalarını senkronla aynı türlere çevirir', async () => {
    const { client } = setup({
      'reference-content/manifest': { error: new FunctionsFetchError({}) },
      'reference-content/climate_profiles': {
        error: new FunctionsHttpError(new Response(null, { status: 500 })),
      },
    });
    await expect(client.getManifest()).rejects.toMatchObject({ kind: 'network' });
    const error = await client.getTable('climate_profiles').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SyncRequestError);
    expect(error).toMatchObject({ kind: 'server', status: 500 });
  });

  it('istek sırasında fırlatılan hata network olur', async () => {
    const client = createReferenceContentClient({
      invoke: () => Promise.reject(new Error('AbortError')),
    });
    await expect(client.getManifest()).rejects.toMatchObject({ kind: 'network' });
  });
});
