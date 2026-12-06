import { createLocationService, type LocationProvider } from './LocationService';

const granted = { status: 'granted', canAskAgain: true };
const undetermined = { status: 'undetermined', canAskAgain: true };
const denied = { status: 'denied', canAskAgain: true };
const blocked = { status: 'denied', canAskAgain: false };

function setup(overrides: Partial<Record<keyof LocationProvider, jest.Mock>> = {}) {
  const location = {
    getForegroundPermissionsAsync: jest.fn(async () => granted),
    requestForegroundPermissionsAsync: jest.fn(async () => granted),
    hasServicesEnabledAsync: jest.fn(async () => true),
    getCurrentPositionAsync: jest.fn(async () => ({
      coords: { latitude: 39.933364123, longitude: 32.859742456, accuracy: 35.6 },
    })),
    ...overrides,
  } as jest.Mocked<LocationProvider>;
  const openSettings = jest.fn(async () => {});
  const service = createLocationService({ location, accuracy: 3, openSettings, timeoutMs: 50 });
  return { location, openSettings, service };
}

describe('LocationService', () => {
  it('izin durumunu okur, izin penceresi açmaz', async () => {
    const { location, service } = setup({
      getForegroundPermissionsAsync: jest.fn(async () => blocked),
    });
    await expect(service.getPermission()).resolves.toEqual({
      status: 'denied',
      canAskAgain: false,
    });
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('bilinmeyen izin durumunu "undetermined" sayar', async () => {
    const { service } = setup({
      getForegroundPermissionsAsync: jest.fn(async () => ({
        status: 'limited',
        canAskAgain: true,
      })),
    });
    await expect(service.getPermission()).resolves.toMatchObject({ status: 'undetermined' });
  });

  it('izin varsa konumu yuvarlayarak döner', async () => {
    const { location, service } = setup();
    await expect(service.locate()).resolves.toEqual({
      ok: true,
      permission: { status: 'granted', canAskAgain: true },
      coordinates: { latitude: 39.93336, longitude: 32.85974, accuracyMeters: 36 },
    });
    expect(location.getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: 3 });
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('izin sorulmadıysa önce izin ister', async () => {
    const { location, service } = setup({
      getForegroundPermissionsAsync: jest.fn(async () => undetermined),
    });
    await expect(service.locate()).resolves.toMatchObject({ ok: true });
    expect(location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('izin reddedilirse permission_denied döner ve konum okunmaz', async () => {
    const { location, service } = setup({
      getForegroundPermissionsAsync: jest.fn(async () => undetermined),
      requestForegroundPermissionsAsync: jest.fn(async () => denied),
    });
    await expect(service.locate()).resolves.toEqual({
      ok: false,
      reason: 'permission_denied',
      permission: { status: 'denied', canAskAgain: true },
    });
    expect(location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it('izin kalıcı reddedildiyse tekrar sormaz', async () => {
    const { location, service } = setup({
      getForegroundPermissionsAsync: jest.fn(async () => blocked),
    });
    await expect(service.locate()).resolves.toMatchObject({
      ok: false,
      reason: 'permission_denied',
      permission: { canAskAgain: false },
    });
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('telefonun konumu kapalıysa services_disabled döner', async () => {
    const { location, service } = setup({ hasServicesEnabledAsync: jest.fn(async () => false) });
    await expect(service.locate()).resolves.toMatchObject({
      ok: false,
      reason: 'services_disabled',
    });
    expect(location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it('konum zamanında gelmezse timeout döner', async () => {
    const { service } = setup({
      getCurrentPositionAsync: jest.fn(() => new Promise<never>(() => {})),
    });
    await expect(service.locate()).resolves.toMatchObject({ ok: false, reason: 'timeout' });
  });

  it('telefon konumu veremezse unavailable döner', async () => {
    const { service } = setup({
      getCurrentPositionAsync: jest.fn(async () => {
        throw new Error('Location request failed');
      }),
    });
    await expect(service.locate()).resolves.toMatchObject({ ok: false, reason: 'unavailable' });
  });

  it('sapma bilinmiyorsa accuracyMeters null olur', async () => {
    const { service } = setup({
      getCurrentPositionAsync: jest.fn(async () => ({
        coords: { latitude: 38.4, longitude: 27.1, accuracy: null },
      })),
    });
    await expect(service.locate()).resolves.toMatchObject({
      coordinates: { latitude: 38.4, longitude: 27.1, accuracyMeters: null },
    });
  });

  it('ayarlar sayfasını açar', async () => {
    const { openSettings, service } = setup();
    await service.openSettings();
    expect(openSettings).toHaveBeenCalledTimes(1);
  });
});
