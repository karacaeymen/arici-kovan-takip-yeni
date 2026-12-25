import { act, renderHook } from '@testing-library/react-native';

import type { ContentFeedbackInput, SubmitFeedbackResult } from '@/services/reference';

import { useContentFeedback } from './useContentFeedback';

const mockSubmit = jest.fn<Promise<SubmitFeedbackResult>, [ContentFeedbackInput]>();
jest.mock('@/services/reference', () => ({
  getContentFeedbackService: () => ({ submit: mockSubmit }),
}));

const RULE = { type: 'rule', ruleId: 'spring-check' } as const;
const FLOW = { type: 'reference_item', table: 'nectar_flows', code: 'kekik' } as const;

function deferred() {
  let resolve: (value: SubmitFeedbackResult) => void = () => undefined;
  const promise = new Promise<SubmitFeedbackResult>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('useContentFeedback', () => {
  beforeEach(() => mockSubmit.mockReset());

  it('içerik kimliğini, nedeni, notu ve bağlamı servise iletir; gönderildi der', async () => {
    mockSubmit.mockResolvedValueOnce({ id: 'f1', status: 'sent' });
    const { result } = await renderHook(() => useContentFeedback());
    expect(result.current.commentMaxLength).toBe(500);

    let status: unknown;
    await act(async () => {
      status = await result.current.submit(
        RULE,
        { reason: 'too_early', comment: 'Bizde nisanda açılır' },
        { climateProfileCode: 'karadeniz', suggestedOn: '2027-03-15' },
      );
    });

    expect(mockSubmit).toHaveBeenCalledWith({
      content: RULE,
      reason: 'too_early',
      comment: 'Bizde nisanda açılır',
      climateProfileCode: 'karadeniz',
      suggestedOn: '2027-03-15',
    });
    expect(status).toBe('sent');
    expect(result.current.result).toBe('sent');
    expect(result.current.submitting).toBe(false);
    expect(result.current.failed).toBe(false);
  });

  it('çevrimdışıyken kuyruğa alındığını bildirir (referans öğesi, bağlamsız)', async () => {
    mockSubmit.mockResolvedValueOnce({ id: 'f2', status: 'queued' });
    const { result } = await renderHook(() => useContentFeedback());

    await act(async () => {
      await result.current.submit(FLOW, { reason: 'not_applicable' });
    });

    expect(mockSubmit).toHaveBeenCalledWith({ content: FLOW, reason: 'not_applicable' });
    expect(result.current.result).toBe('queued');
  });

  it('kaydedilemezse hata gösterir; yeniden denemede hata kalkar', async () => {
    mockSubmit.mockRejectedValueOnce(new Error('disk dolu'));
    const { result } = await renderHook(() => useContentFeedback());

    let status: unknown = 'yok';
    await act(async () => {
      status = await result.current.submit(RULE, { reason: 'other' });
    });
    expect(status).toBeNull();
    expect(result.current.failed).toBe(true);
    expect(result.current.result).toBeNull();
    expect(result.current.submitting).toBe(false);

    mockSubmit.mockResolvedValueOnce({ id: 'f3', status: 'sent' });
    await act(async () => {
      await result.current.submit(RULE, { reason: 'other' });
    });
    expect(result.current.failed).toBe(false);
    expect(result.current.result).toBe('sent');
  });

  it('gönderim sürerken ikinci basışı yok sayar', async () => {
    const pending = deferred();
    mockSubmit.mockReturnValueOnce(pending.promise);
    const { result } = await renderHook(() => useContentFeedback());

    let first: Promise<unknown> = Promise.resolve();
    await act(async () => {
      first = result.current.submit(RULE, { reason: 'too_late' });
    });
    expect(result.current.submitting).toBe(true);

    let second: unknown = 'yok';
    await act(async () => {
      second = await result.current.submit(RULE, { reason: 'too_late' });
    });
    expect(second).toBeNull();
    expect(mockSubmit).toHaveBeenCalledTimes(1);

    await act(async () => {
      pending.resolve({ id: 'f4', status: 'sent' });
      await first;
    });
    expect(result.current.submitting).toBe(false);
    expect(result.current.result).toBe('sent');
  });

  it('reset sonrası geç gelen sonucu yeni panele yazmaz; yeni gönderime izin verir', async () => {
    const pending = deferred();
    mockSubmit.mockReturnValueOnce(pending.promise);
    const { result } = await renderHook(() => useContentFeedback());

    let first: Promise<unknown> = Promise.resolve();
    await act(async () => {
      first = result.current.submit(RULE, { reason: 'too_late' });
    });
    await act(async () => result.current.reset());
    expect(result.current.submitting).toBe(false);

    await act(async () => {
      pending.resolve({ id: 'f5', status: 'sent' });
      await first;
    });
    expect(result.current.result).toBeNull();

    mockSubmit.mockResolvedValueOnce({ id: 'f6', status: 'queued' });
    await act(async () => {
      await result.current.submit(FLOW, { reason: 'too_early' });
    });
    expect(mockSubmit).toHaveBeenCalledTimes(2);
    expect(result.current.result).toBe('queued');
  });
});
