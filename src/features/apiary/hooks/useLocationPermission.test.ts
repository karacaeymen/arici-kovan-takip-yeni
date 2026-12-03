import { act, renderHook, waitFor } from '@testing-library/react-native';

import type { LocateResult, LocationPermission } from '@/services/location';

import { useLocationPermission } from './useLocationPermission';

const granted: LocationPermission = { status: 'granted', canAskAgain: true };
const undetermined: LocationPermission = { status: 'undetermined', canAskAgain: true };
const blocked: LocationPermission = { status: 'denied', canAskAgain: false };

const mockService = {
  getPermission: jest.fn<Promise<LocationPermission>, []>(async () => undetermined),
  locate: jest.fn<Promise<LocateResult>, []>(),
  openSettings: jest.fn(async () => {}),
};
jest.mock('@/services/location', () => ({
  ...jest.requireActual('@/services/location/manualCoordinates'),
  getLocationService: () => mockService,
}));

describe('useLocationPermission', () => {
  beforeEach(() => jest.clearAllMocks());

  it('izin durumunu okur', async () => {
    mockService.getPermission.mockResolvedValueOnce(granted);
    const { result } = await renderHook(() => useLocationPermission());

    await waitFor(() => expect(result.current.permission).toEqual(granted));
    expect(result.current.granted).toBe(true);
    expect(result.current.canAskAgain).toBe(true);
  });

  it('izin okunamazsa sorulmamış sayar', async () => {
    mockService.getPermission.mockRejectedValueOnce(new Error('yok'));
    const { result } = await renderHook(() => useLocationPermission());

    await waitFor(() => expect(result.current.permission).toEqual(undetermined));
    expect(result.current.granted).toBe(false);
  });

  it('konumu alır ve izni günceller', async () => {
    const coordinates = { latitude: 39.9, longitude: 32.8, accuracyMeters: 20 };
    mockService.locate.mockResolvedValueOnce({ ok: true, coordinates, permission: granted });
    const { result } = await renderHook(() => useLocationPermission());

    let value: unknown;
    await act(async () => {
      value = await result.current.locate();
    });

    expect(value).toEqual({ ok: true, coordinates });
    expect(result.current.granted).toBe(true);
    expect(result.current.failure).toBeNull();
    expect(result.current.locating).toBe(false);
  });

  it('izin reddedilirse nedenini verir', async () => {
    mockService.locate.mockResolvedValueOnce({
      ok: false,
      reason: 'permission_denied',
      permission: blocked,
    });
    const { result } = await renderHook(() => useLocationPermission());

    let value: unknown;
    await act(async () => {
      value = await result.current.locate();
    });

    expect(value).toEqual({ ok: false, reason: 'permission_denied' });
    expect(result.current.failure).toBe('permission_denied');
    expect(result.current.canAskAgain).toBe(false);

    await act(async () => result.current.clearFailure());
    expect(result.current.failure).toBeNull();
  });

  it('beklenmeyen hata unavailable olur', async () => {
    mockService.locate.mockRejectedValueOnce(new Error('çöktü'));
    const { result } = await renderHook(() => useLocationPermission());

    await act(async () => {
      await result.current.locate();
    });

    expect(result.current.failure).toBe('unavailable');
  });

  it('ayarları açar', async () => {
    const { result } = await renderHook(() => useLocationPermission());
    await act(async () => result.current.openSettings());
    expect(mockService.openSettings).toHaveBeenCalledTimes(1);
  });
});
