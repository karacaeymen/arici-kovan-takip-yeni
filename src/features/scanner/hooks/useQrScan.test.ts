import { act, renderHook } from '@testing-library/react-native';
import { AppState, Linking } from 'react-native';

import { useQrScan } from './useQrScan';

const mockResolveQr = jest.fn();
jest.mock('../../../services/navigation', () => ({
  getDeepLinkRoutingService: () => ({ resolveQr: mockResolveQr }),
}));
const mockRequest = jest.fn(() => Promise.resolve());
const mockRefresh = jest.fn(() => Promise.resolve());
let mockPermission: { granted: boolean; canAskAgain: boolean } | null;
jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [mockPermission, mockRequest, mockRefresh],
}));

const ROUTE = { pathname: '/hives/[id]/queen', params: { id: 'k1' } };

beforeEach(() => {
  jest.clearAllMocks();
  mockPermission = { granted: true, canAskAgain: true };
});

describe('useQrScan', () => {
  it('kovanı bir kez açar; kameranın tekrar bildirdiği kod yok sayılır', async () => {
    mockResolveQr.mockReturnValue({ ok: true, route: ROUTE });
    const onFound = jest.fn();
    const { result } = await renderHook(() => useQrScan(onFound));

    await act(async () => {
      result.current.scan('qr');
      result.current.scan('qr');
    });

    expect(onFound).toHaveBeenCalledTimes(1);
    expect(onFound).toHaveBeenCalledWith(ROUTE);
  });

  it('hatada durur; "tekrar okut" yeni koda izin verir', async () => {
    mockResolveQr.mockReturnValueOnce({ ok: false, error: 'unknown' });
    const { result } = await renderHook(() => useQrScan(jest.fn()));

    await act(async () => result.current.scan('x'));
    await act(async () => result.current.scan('y'));
    expect(result.current.error).toBe('unknown');
    expect(mockResolveQr).toHaveBeenCalledTimes(1);

    await act(async () => result.current.retry());
    expect(result.current.error).toBeNull();
    mockResolveQr.mockImplementationOnce(() => {
      throw new Error('disk');
    });
    await act(async () => result.current.scan('y'));
    expect(result.current.error).toBe('failed');
  });

  it('izni ister; telefon artık sormuyorsa ayarları açar', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    mockPermission = { granted: false, canAskAgain: true };
    const { result, rerender } = await renderHook(() => useQrScan(jest.fn()));
    await act(async () => result.current.askPermission());
    expect(mockRequest).toHaveBeenCalled();
    expect(openSettings).not.toHaveBeenCalled();

    mockPermission = { granted: false, canAskAgain: false };
    await rerender(undefined);
    await act(async () => result.current.askPermission());
    expect(openSettings).toHaveBeenCalled();
  });

  it('uygulamaya geri dönülünce izni yeniden okur', async () => {
    const listen = jest.spyOn(AppState, 'addEventListener');
    await renderHook(() => useQrScan(jest.fn()));
    const listener = listen.mock.calls.find(([event]) => event === 'change')?.[1];
    await act(async () => listener?.('active'));
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });
});
