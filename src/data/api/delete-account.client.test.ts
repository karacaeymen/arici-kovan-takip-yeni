import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import { createDeleteAccountClient } from './delete-account.client';
import type { FunctionsInvoker } from './sync.client';

// Telefondaki güvenli depo Node'da yok; Supabase istemcisi yüklenirken sahtesi kullanılır.
jest.mock('expo-secure-store', () => ({}));

function setup(response: { data?: unknown; error?: unknown } | Error) {
  const invoke = jest.fn<
    ReturnType<FunctionsInvoker['invoke']>,
    Parameters<FunctionsInvoker['invoke']>
  >(async () => {
    if (response instanceof Error) throw response;
    return { data: response.data ?? null, error: response.error ?? null };
  });
  return { invoke, client: createDeleteAccountClient({ invoke }) };
}

describe('hesap silme istemcisi', () => {
  it('POST delete-account ile onayı gönderir', async () => {
    const { invoke, client } = setup({ data: { deleted: true } });
    await expect(client.deleteAccount()).resolves.toBeUndefined();
    expect(invoke).toHaveBeenCalledWith('delete-account', {
      method: 'POST',
      body: { confirm: true },
      timeout: 30_000,
    });
  });

  it('sözleşmeye uymayan yanıt invalid_response verir', async () => {
    const { client } = setup({ data: { deleted: false } });
    await expect(client.deleteAccount()).rejects.toMatchObject({ kind: 'invalid_response' });
  });

  it('401 unauthorized, 500 server olarak çevrilir', async () => {
    const unauthorized = setup({
      error: new FunctionsHttpError(new Response(null, { status: 401 })),
    });
    await expect(unauthorized.client.deleteAccount()).rejects.toMatchObject({
      kind: 'unauthorized',
    });
    const server = setup({ error: new FunctionsHttpError(new Response(null, { status: 500 })) });
    await expect(server.client.deleteAccount()).rejects.toMatchObject({
      kind: 'server',
      status: 500,
    });
  });

  it('bağlantı hatası network olarak çevrilir', async () => {
    const { client } = setup(new FunctionsFetchError(new Error('offline')));
    await expect(client.deleteAccount()).rejects.toMatchObject({ kind: 'network' });
  });
});
