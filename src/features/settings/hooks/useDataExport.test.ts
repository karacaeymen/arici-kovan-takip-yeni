import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createCsvExportService } from '@/services/export/CsvExportService';
import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { csvExportTexts } from '../components/csvExportTexts';
import { createDataExportService, type DataExportService } from '../services/DataExportService';

import { useDataExport } from './useDataExport';

// Gerçek `expo-sqlite` telefondadır; yalnızca "tablo değişti" bildirimi taklit edilir.
type ChangeListener = (event: { tableName: string }) => void;
const mockListeners = new Set<ChangeListener>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: ChangeListener) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));
const notifyApiaries = () =>
  mockListeners.forEach((listener) => listener({ tableName: 'apiaries' }));

let mockService: DataExportService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services/DataExportService'),
  getDataExportService: () => mockService,
}));
const mockAuth = createAuthServiceMock({ status: 'signedIn', user: TEST_USER });
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);

const files = {
  writeFile: jest.fn(async (fileName: string) => `file:///cache/${fileName}`),
  share: jest.fn(async () => undefined),
};
const TEXTS = csvExportTexts();

const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';

function setup() {
  const clock = createFixedClock('2026-12-25T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  repos.businesses.create({ id: IDS.business, ownerId: TEST_USER.id, name: 'Karaca Arıcılık' });
  for (const [id, name] of [
    [IDS.apiary, 'Yayla'],
    [IDS.apiary2, 'Köy'],
  ] as const) {
    repos.apiaries.create({
      id,
      businessId: IDS.business,
      name,
      climateProfileCode: null,
      latitude: null,
      longitude: null,
      locationSource: null,
      notes: null,
    });
  }
  for (const [id, apiaryId, number] of [
    [IDS.hive, IDS.apiary, 1],
    [HIVE2, IDS.apiary2, 2],
  ] as const) {
    repos.hives.create({
      id,
      businessId: IDS.business,
      apiaryId,
      number,
      name: null,
      status: 'active',
      notes: null,
    });
  }
  const feeding = (id: string, hiveId: string, fedOn: string) =>
    repos.feedings.create({
      id,
      businessId: IDS.business,
      hiveId,
      fedOn,
      feedType: 'sugar_syrup',
      amount: 1.5,
      unit: 'l',
      notes: null,
    });
  feeding('00000000-0000-4000-8000-000000000001', IDS.hive, '2026-11-01');
  feeding('00000000-0000-4000-8000-000000000002', HIVE2, '2026-12-01');
  const csv = createCsvExportService({
    sources: {
      apiaries: (id) => repos.apiaries.listByBusiness(id),
      hives: (id) => repos.hives.listByBusiness(id),
      inspections: (id) => repos.inspections.watchByBusiness(id).all(),
      treatments: (id) => repos.treatments.watchByBusiness(id).all(),
      feedings: (id) => repos.feedings.listByBusiness(id),
      harvests: (id) => repos.harvests.watchByBusiness(id).all(),
    },
    ...files,
    clock,
  });
  mockService = createDataExportService({
    businesses: repos.businesses,
    apiaries: repos.apiaries,
    csv,
  });
  return { repos };
}

async function render() {
  const hook = await renderHook(() => useDataExport());
  await waitFor(() => expect(hook.result.current.loaded).toBe(true));
  await waitFor(() => expect(hook.result.current.counts).not.toBeNull());
  return hook;
}

describe('useDataExport', () => {
  beforeEach(() => jest.clearAllMocks());

  it('arılıkları ada göre ve süzgece uyan kayıt sayılarını verir', async () => {
    setup();
    const { result } = await render();

    expect(result.current.apiaries.map((a) => a.name)).toEqual(['Köy', 'Yayla']);
    expect(result.current.values).toEqual({
      dataset: 'inspections',
      apiaryId: null,
      from: '',
      to: '',
    });
    expect(result.current.counts).toEqual({
      hives: 2,
      inspections: 0,
      treatments: 0,
      feedings: 2,
      harvests: 0,
    });
    expect(result.current.selectedCount).toBe(0);

    await act(async () => result.current.change({ dataset: 'feedings', apiaryId: IDS.apiary }));
    expect(result.current.counts?.feedings).toBe(1);
    expect(result.current.selectedCount).toBe(1);

    await act(async () => result.current.change({ apiaryId: null, from: '15.11.2026' }));
    expect(result.current.counts?.feedings).toBe(1);
    expect(result.current.counts?.hives).toBe(2);
  });

  it('yazılan tarih hatasını dışa aktarmaya basınca gösterir; ters aralığı hemen gösterir', async () => {
    setup();
    const { result } = await render();

    await act(async () => result.current.change({ from: '01.12' }));
    expect(result.current.counts).toBeNull();
    expect(result.current.errors).toEqual({});

    await act(async () => result.current.exportCsv(TEXTS));
    expect(result.current.errors).toEqual({ from: 'invalid' });
    expect(files.writeFile).not.toHaveBeenCalled();

    await act(async () => result.current.change({ from: '10.12.2026', to: '01.12.2026' }));
    expect(result.current.errors).toEqual({ to: 'before_start' });
    expect(result.current.counts).toBeNull();
  });

  it('CSV yazar ve paylaşır; süzgeç değişince sonuç silinir', async () => {
    setup();
    const { result } = await render();
    await act(async () => result.current.change({ dataset: 'feedings' }));

    await act(async () => result.current.exportCsv(TEXTS));

    expect(files.writeFile).toHaveBeenCalledWith('beslemeler-2026-12-25.csv', expect.any(String));
    expect(files.share).toHaveBeenCalledWith(
      'file:///cache/beslemeler-2026-12-25.csv',
      'Verileri paylaş',
    );
    expect(result.current.status).toBe('done');
    expect(result.current.result).toEqual({ fileName: 'beslemeler-2026-12-25.csv', rowCount: 2 });

    await act(async () => result.current.change({ apiaryId: IDS.apiary2 }));
    expect(result.current.status).toBe('idle');
    expect(result.current.result).toBeNull();
  });

  it('kayıt yoksa boş sonucu, dosya yazılamazsa hatayı bildirir', async () => {
    setup();
    const { result } = await render();

    await act(async () => result.current.exportCsv(TEXTS));
    expect(result.current.status).toBe('empty');
    expect(files.writeFile).not.toHaveBeenCalled();

    files.writeFile.mockRejectedValueOnce(new Error('disk dolu'));
    await act(async () => result.current.change({ dataset: 'feedings' }));
    await act(async () => result.current.exportCsv(TEXTS));
    expect(result.current.status).toBe('failed');
  });

  it('seçilen arılık silinirse süzgeç tüm arılıklara döner', async () => {
    const { repos } = setup();
    const { result } = await render();
    await act(async () => result.current.change({ apiaryId: IDS.apiary2 }));
    expect(result.current.values.apiaryId).toBe(IDS.apiary2);

    await act(async () => {
      repos.apiaries.remove(IDS.apiary2);
      notifyApiaries();
    });

    await waitFor(() => expect(result.current.values.apiaryId).toBeNull());
    expect(result.current.apiaries.map((a) => a.name)).toEqual(['Yayla']);
  });
});
