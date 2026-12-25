import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import { createPushTokensClient, type PushFunctionsInvoker } from './push-tokens.client';
import { SyncRequestError } from './sync.client';

// Telefondaki güvenli depo Node'da yok; Supabase istemcisi yüklenirken sahtesi kullanılır.
jest.mock('expo-secure-store', () => ({}));

const TOKEN = 'ExponentPushToken[abc]';

function setup(response: { data?: unknown; error?: unknown } | Error = {}) {
  const invoke = jest.fn<
    ReturnType<PushFunctionsInvoker['invoke']>,
    Parameters<PushFunctionsInvoker['invoke']>
  >(async () => {
    if (response instanceof Error) throw response;
    return { data: response.data ?? null, error: response.error ?? null };
  });
  return { invoke, client: createPushTokensClient({ invoke }) };
}

describe('push belirteci istemcisi', () => {
  it('kaydı POST push-tokens ile, belirteç ve platformla gönderir', async () => {
    const { invoke, client } = setup();
    await client.register(TOKEN, 'android');
    expect(invoke).toHaveBeenCalledWith('push-tokens', {
      method: 'POST',
      body: { token: TOKEN, platform: 'android' },
      timeout: 15_000,
    });
  });

  it('silmeyi DELETE ile, belirteci URL için kodlayarak ve kısa zaman aşımıyla gönderir', async () => {
    const { invoke, client } = setup();
    await client.unregister(TOKEN);
    expect(invoke).toHaveBeenCalledWith('push-tokens/ExponentPushToken%5Babc%5D', {
      method: 'DELETE',
      body: undefined,
      timeout: 5_000,
    });
  });

  it('401 yanıtını unauthorized, 500 yanıtını server hatasına çevirir', async () => {
    const unauthorized = setup({
      error: new FunctionsHttpError(new Response(null, { status: 401 })),
    });
    await expect(unauthorized.client.register(TOKEN, 'ios')).rejects.toMatchObject({
      kind: 'unauthorized',
    });
    const server = setup({ error: new FunctionsHttpError(new Response(null, { status: 500 })) });
    await expect(server.client.unregister(TOKEN)).rejects.toMatchObject({
      kind: 'server',
      status: 500,
    });
  });

  it('bağlantı hatasını network hatasına çevirir', async () => {
    const { client } = setup({ error: new FunctionsFetchError(new Error('offline')) });
    const failure = client.register(TOKEN, 'ios');
    await expect(failure).rejects.toBeInstanceOf(SyncRequestError);
    await expect(failure).rejects.toMatchObject({ kind: 'network' });
    await expect(setup(new Error('abort')).client.unregister(TOKEN)).rejects.toMatchObject({
      kind: 'network',
    });
  });
});
