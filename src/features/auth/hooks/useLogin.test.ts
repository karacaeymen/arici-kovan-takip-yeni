import { act, renderHook } from '@testing-library/react-native';

import { AuthRequestError } from '@/data/api/auth.client';
import { createAuthServiceMock, TEST_EMAIL } from '@/test-utils/auth-mock';

import { useLogin } from './useLogin';

const mockAuth = createAuthServiceMock();
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);

describe('useLogin', () => {
  beforeEach(() => jest.clearAllMocks());

  it('kodu gönderir ve doğrulamada kullanılacak adresi döndürür', async () => {
    const { result } = await renderHook(() => useLogin());

    await act(async () => result.current.changeEmail('ali@ornek.com'));
    let email: string | null = null;
    await act(async () => {
      email = await result.current.submit();
    });

    expect(mockAuth.service.requestCode).toHaveBeenCalledWith('ali@ornek.com');
    expect(email).toBe(TEST_EMAIL);
    expect(result.current.error).toBeNull();
    expect(result.current.sending).toBe(false);
  });

  it('hatada türünü verir ve null döner; adres değişince hata silinir', async () => {
    mockAuth.service.requestCode.mockRejectedValueOnce(
      new AuthRequestError('invalid_email', 'geçersiz'),
    );
    const { result } = await renderHook(() => useLogin());

    let email: string | null = 'x';
    await act(async () => {
      email = await result.current.submit();
    });
    expect(email).toBeNull();
    expect(result.current.error).toBe('invalid_email');

    await act(async () => result.current.changeEmail('a'));
    expect(result.current.error).toBeNull();
  });

  it('beklenmeyen hatayı unknown sayar', async () => {
    mockAuth.service.requestCode.mockRejectedValueOnce(new Error('bozuk'));
    const { result } = await renderHook(() => useLogin());

    await act(async () => {
      await result.current.submit();
    });

    expect(result.current.error).toBe('unknown');
  });

  it('gönderim sürerken ikinci kez göndermez', async () => {
    let finish: (email: string) => void = () => {};
    mockAuth.service.requestCode.mockImplementationOnce(
      () => new Promise<string>((resolve) => (finish = resolve)),
    );
    const { result } = await renderHook(() => useLogin());

    let first: Promise<string | null> = Promise.resolve(null);
    await act(async () => {
      first = result.current.submit();
    });
    expect(result.current.sending).toBe(true);
    await act(async () => {
      await result.current.submit();
    });
    await act(async () => {
      finish(TEST_EMAIL);
      await first;
    });

    expect(mockAuth.service.requestCode).toHaveBeenCalledTimes(1);
  });
});
