import { act, renderHook } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import type { Apiary } from '@/domain/entities/apiary';
import { createFixedClock } from '@/lib/clock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { type ApiaryService, createApiaryService } from '../services/ApiaryService';

import { useApiaryForm } from './useApiaryForm';
import type { LocateOutcome } from './useLocationPermission';

jest.mock('expo-secure-store', () => ({}));

let mockService: ApiaryService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services/ApiaryService'),
  getApiaryService: () => mockService,
}));

const mockPermission = {
  permission: null,
  granted: false,
  canAskAgain: true,
  locating: false,
  failure: null as string | null,
  locate: jest.fn<Promise<LocateOutcome>, []>(),
  openSettings: jest.fn(),
  clearFailure: jest.fn(),
};
jest.mock('./useLocationPermission', () => ({ useLocationPermission: () => mockPermission }));

function setup() {
  const clock = createFixedClock('2026-12-03T10:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  mockService = createApiaryService({
    apiaries: repos.apiaries,
    businesses: repos.businesses,
    hives: repos.hives,
    clock,
    createId: () => IDS.apiary,
  });
  return repos;
}

const renderCreate = (businessId: string | null = IDS.business) =>
  renderHook(() => useApiaryForm({ mode: 'create', businessId }));

describe('useApiaryForm: ekleme', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPermission.granted = false;
    mockPermission.canAskAgain = true;
  });

  it('adla kaydeder', async () => {
    const repos = setup();
    const { result } = await renderCreate();

    await act(async () => result.current.setName('Yayla'));
    let saved: Apiary | null = null;
    await act(async () => {
      saved = result.current.submit();
    });

    expect(saved).toMatchObject({ id: IDS.apiary, name: 'Yayla' });
    expect(repos.apiaries.getById(IDS.apiary)?.name).toBe('Yayla');
  });

  it('hataları gösterir, değişen alanın hatasını temizler', async () => {
    setup();
    const { result } = await renderCreate();

    await act(async () => {
      result.current.submit();
    });
    expect(result.current.errors).toEqual({ name: 'required' });

    await act(async () => result.current.setName('Y'));
    expect(result.current.errors).toEqual({});
  });

  it('işletme henüz yoksa kaydetmez ve hazır değildir', async () => {
    setup();
    const { result } = await renderCreate(null);
    expect(result.current.ready).toBe(false);

    await act(async () => {
      expect(result.current.submit()).toBeNull();
    });
    expect(result.current.failed).toBe(true);
  });

  it('izin yoksa konum istenince önce açık rıza paneli açılır; kabul edilince konum alınır', async () => {
    setup();
    mockPermission.locate.mockResolvedValueOnce({
      ok: true,
      coordinates: { latitude: 39.9, longitude: 32.8, accuracyMeters: 10 },
    });
    const { result } = await renderCreate();

    await act(async () => result.current.location.request());
    expect(result.current.location.consentVisible).toBe(true);
    expect(mockPermission.locate).not.toHaveBeenCalled();

    await act(async () => result.current.location.allow());
    expect(result.current.location.consentVisible).toBe(false);
    expect(result.current.values.location).toEqual({
      kind: 'gps',
      latitude: 39.9,
      longitude: 32.8,
    });
  });

  it('izin zaten varsa panel açılmadan konum alınır', async () => {
    setup();
    mockPermission.granted = true;
    mockPermission.locate.mockResolvedValueOnce({
      ok: true,
      coordinates: { latitude: 38.4, longitude: 27.1, accuracyMeters: null },
    });
    const { result } = await renderCreate();

    await act(async () => result.current.location.request());

    expect(result.current.location.consentVisible).toBe(false);
    expect(result.current.values.location).toMatchObject({ kind: 'gps', latitude: 38.4 });
  });

  it('izin reddedilirse elle girişe geçer ve elle konumla kaydeder', async () => {
    const repos = setup();
    mockPermission.locate.mockResolvedValueOnce({ ok: false, reason: 'permission_denied' });
    const { result } = await renderCreate();

    await act(async () => result.current.location.allow());
    expect(result.current.values.location).toEqual({ kind: 'manual', latitude: '', longitude: '' });

    await act(async () => {
      result.current.setName('Ova');
      result.current.location.setLatitude('38,42');
      result.current.location.setLongitude('27,14');
    });
    await act(async () => {
      result.current.submit();
    });
    expect(repos.apiaries.getById(IDS.apiary)).toMatchObject({
      latitude: 38.42,
      longitude: 27.14,
      locationSource: 'manual',
    });
  });

  it('zaman aşımında konumsuz kalır; elle giriş seçilebilir ve konum kaldırılabilir', async () => {
    setup();
    mockPermission.locate.mockResolvedValueOnce({ ok: false, reason: 'timeout' });
    const { result } = await renderCreate();

    await act(async () => result.current.location.allow());
    expect(result.current.values.location).toEqual({ kind: 'none' });

    await act(async () => result.current.location.chooseManual());
    expect(result.current.values.location.kind).toBe('manual');

    await act(async () => result.current.location.clear());
    expect(result.current.values.location).toEqual({ kind: 'none' });
  });

  it('geçersiz elle konumda alan hatası verir', async () => {
    setup();
    const { result } = await renderCreate();

    await act(async () => {
      result.current.setName('Ova');
      result.current.location.chooseManual();
      result.current.location.setLatitude('abc');
    });
    await act(async () => {
      result.current.submit();
    });

    expect(result.current.errors).toEqual({ latitude: 'invalid', longitude: 'required' });
    await act(async () => result.current.location.setLatitude('38'));
    expect(result.current.errors).toEqual({ longitude: 'required' });
  });

  it('ayarlar açılınca panel kapanır', async () => {
    setup();
    const { result } = await renderCreate();
    await act(async () => result.current.location.request());
    await act(async () => result.current.location.openSettings());

    expect(mockPermission.openSettings).toHaveBeenCalled();
    expect(result.current.location.consentVisible).toBe(false);
  });
});

describe('useApiaryForm: düzenleme', () => {
  it('kayıt yüklenince formu doldurur ve günceller', async () => {
    const repos = setup();
    const created = mockService.create(IDS.business, {
      name: 'Yayla',
      notes: '',
      climateProfileCode: null,
      location: { kind: 'manual', latitude: '39,9', longitude: '32,8' },
    });
    if (!created.ok) throw new Error('kaydedilemedi');

    const { result, rerender } = await renderHook(
      ({ apiary }: { apiary: Apiary | null }) => useApiaryForm({ mode: 'edit', apiary }),
      { initialProps: { apiary: null } },
    );
    expect(result.current.ready).toBe(false);

    await rerender({ apiary: created.apiary });
    expect(result.current.values).toMatchObject({
      name: 'Yayla',
      location: { kind: 'manual', latitude: '39,9', longitude: '32,8' },
    });

    await act(async () => result.current.setNotes('Kuzey yamacı'));
    await act(async () => {
      result.current.submit();
    });
    expect(repos.apiaries.getById(IDS.apiary)?.notes).toBe('Kuzey yamacı');
  });
});
