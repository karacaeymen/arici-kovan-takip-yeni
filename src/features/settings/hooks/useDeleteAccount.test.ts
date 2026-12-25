import { act, renderHook } from '@testing-library/react-native';

import { SyncRequestError } from '@/data/api/sync.client';

import { useDeleteAccount } from './useDeleteAccount';

const mockDeletion = {
  deleteAccount: jest.fn(async () => ({ localDataCleared: true })),
};
jest.mock('@/services/auth', () => ({ getAccountDeletionService: () => mockDeletion }));

describe('useDeleteAccount', () => {
  beforeEach(() => jest.clearAllMocks());

  it('hesabı siler ve başarıyı bildirir; ekran kapanacağı için meşgul kalır', async () => {
    const { result } = await renderHook(() => useDeleteAccount());
    expect(result.current.deleting).toBe(false);

    let done = false;
    await act(async () => {
      done = await result.current.deleteAccount();
    });

    expect(done).toBe(true);
    expect(mockDeletion.deleteAccount).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBeNull();
    expect(result.current.deleting).toBe(true);
  });

  it('silme sürerken ikinci basış yeni istek açmaz', async () => {
    let finish: () => void = () => {};
    mockDeletion.deleteAccount.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ localDataCleared: true });
        }),
    );
    const { result } = await renderHook(() => useDeleteAccount());

    let first: Promise<boolean> = Promise.resolve(false);
    let second = true;
    await act(async () => {
      first = result.current.deleteAccount();
      second = await result.current.deleteAccount();
    });
    expect(result.current.deleting).toBe(true);
    await act(async () => {
      finish();
      await first;
    });

    expect(second).toBe(false);
    expect(mockDeletion.deleteAccount).toHaveBeenCalledTimes(1);
  });

  it.each([
    [new SyncRequestError('network', 'Sunucuya ulaşılamadı'), 'offline'],
    [new SyncRequestError('unauthorized', 'Oturum gerekli', 401), 'session'],
    [new SyncRequestError('server', 'Sunucu hatası (500)', 500), 'failed'],
    [new SyncRequestError('invalid_response', 'yanıt sözleşmeye uymuyor'), 'failed'],
    [new Error('beklenmeyen'), 'failed'],
    ['metin', 'failed'],
  ])('hata türünü ekrana çevirir (%s → %s); yeniden denenebilir', async (error, expected) => {
    mockDeletion.deleteAccount.mockRejectedValueOnce(error);
    const { result } = await renderHook(() => useDeleteAccount());

    let done = true;
    await act(async () => {
      done = await result.current.deleteAccount();
    });

    expect(done).toBe(false);
    expect(result.current.error).toBe(expected);
    expect(result.current.deleting).toBe(false);

    await act(async () => {
      done = await result.current.deleteAccount();
    });
    expect(done).toBe(true);
    expect(result.current.error).toBeNull();
    expect(mockDeletion.deleteAccount).toHaveBeenCalledTimes(2);
  });
});
