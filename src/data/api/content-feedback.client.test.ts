import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import type { ContentFeedbackPayload } from '../../domain/reference/content-feedback';

import {
  createContentFeedbackClient,
  isPermanentFeedbackRejection,
} from './content-feedback.client';
import { type FunctionsInvoker, SyncRequestError } from './sync.client';

// Telefondaki güvenli depo Node'da yok; Supabase istemcisi yüklenirken sahtesi kullanılır.
jest.mock('expo-secure-store', () => ({}));

const payload: ContentFeedbackPayload = {
  id: '00000000-0000-4000-8000-0000000000f1',
  contentType: 'rule',
  contentKey: 'spring-check',
  reason: 'too_early',
  comment: null,
  climateProfileCode: 'karadeniz_dogu',
  suggestedOn: '2027-03-01',
  createdAt: '2026-12-25T09:00:00.000Z',
};

function setup(response: { data?: unknown; error?: unknown } | Error) {
  const invoke = jest.fn<
    ReturnType<FunctionsInvoker['invoke']>,
    Parameters<FunctionsInvoker['invoke']>
  >(async () => {
    if (response instanceof Error) throw response;
    return { data: response.data ?? null, error: response.error ?? null };
  });
  return { invoke, client: createContentFeedbackClient({ invoke }) };
}

const httpError = (status: number) => new FunctionsHttpError(new Response(null, { status }));

describe('içerik geri bildirimi istemcisi', () => {
  it('gövdeyi POST content-feedback ile gönderir', async () => {
    const { invoke, client } = setup({ data: { id: payload.id } });

    await expect(client.send(payload)).resolves.toBeUndefined();
    expect(invoke).toHaveBeenCalledWith('content-feedback', {
      method: 'POST',
      body: payload,
      timeout: 30_000,
    });
  });

  it('yanıt başka bir kimlik ya da biçim taşırsa invalid_response verir', async () => {
    for (const data of [{ id: 'baska' }, null, { ok: true }]) {
      await expect(setup({ data }).client.send(payload)).rejects.toMatchObject({
        kind: 'invalid_response',
      });
    }
  });

  it('bağlantı hatası network, 401 unauthorized, 500 server olur', async () => {
    await expect(
      setup({ error: new FunctionsFetchError(new Error('ağ yok')) }).client.send(payload),
    ).rejects.toMatchObject({ kind: 'network' });
    await expect(setup(new Error('fetch failed')).client.send(payload)).rejects.toMatchObject({
      kind: 'network',
    });
    await expect(setup({ error: httpError(401) }).client.send(payload)).rejects.toMatchObject({
      kind: 'unauthorized',
    });
    await expect(setup({ error: httpError(500) }).client.send(payload)).rejects.toMatchObject({
      kind: 'server',
      status: 500,
    });
  });
});

describe('isPermanentFeedbackRejection', () => {
  it('yalnızca 400 ve 422 kalıcı rettir', () => {
    expect(isPermanentFeedbackRejection(new SyncRequestError('server', 'x', 400))).toBe(true);
    expect(isPermanentFeedbackRejection(new SyncRequestError('server', 'x', 422))).toBe(true);
    expect(isPermanentFeedbackRejection(new SyncRequestError('server', 'x', 500))).toBe(false);
    expect(isPermanentFeedbackRejection(new SyncRequestError('server', 'x', 429))).toBe(false);
    expect(isPermanentFeedbackRejection(new SyncRequestError('network', 'x'))).toBe(false);
    expect(isPermanentFeedbackRejection(new Error('x'))).toBe(false);
  });
});
