import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { createHiveService, type HiveService } from '../services/HiveService';
import { createPdfExportService, type PdfExportService } from '../services/PdfExportService';

import { useQrPrint } from './useQrPrint';

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));

let mockHiveService: HiveService;
let mockPdf: PdfExportService;
const mockDeps = {
  qrSvg: jest.fn(async (text: string) => `<svg>${text}</svg>`),
  printToPdf: jest.fn(async () => 'file:///etiket.pdf'),
  share: jest.fn(async () => undefined),
};
jest.mock('../services', () => ({
  ...jest.requireActual('../services'),
  getHiveService: () => mockHiveService,
  getPdfExportService: () => mockPdf,
}));
const mockAuth = createAuthServiceMock({ status: 'signedIn', user: TEST_USER });
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);

function setup() {
  const clock = createFixedClock('2026-12-23T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  repos.businesses.create({ id: IDS.business, ownerId: TEST_USER.id, name: 'Karaca Arıcılık' });
  repos.apiaries.create({
    id: IDS.apiary,
    businessId: IDS.business,
    name: 'Yayla',
    climateProfileCode: null,
    latitude: null,
    longitude: null,
    locationSource: null,
    notes: null,
  });
  let next = 0;
  mockHiveService = createHiveService({
    hives: repos.hives,
    apiaries: repos.apiaries,
    businesses: repos.businesses,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  mockPdf = createPdfExportService(mockDeps);
  return mockHiveService.createRange(
    { id: IDS.apiary, businessId: IDS.business },
    { from: '1', to: '3' },
  );
}

const TEXTS = { number: 'No. {{number}}', title: 'Etiketler' };

describe('useQrPrint', () => {
  beforeEach(() => jest.clearAllMocks());

  it('seçilen kovanların etiketlerini, önizlemeyi ve sayfa sayısını verir; PDF üretir', async () => {
    const created = setup();
    if (!created.ok) throw new Error('kovanlar eklenemedi');
    const ids = [created.hives[2]!.id, created.hives[0]!.id];
    const { result } = await renderHook(() => useQrPrint(ids));

    await waitFor(() => expect(result.current.previewSvg).not.toBeNull());
    expect(result.current.labels.map((l) => [l.number, l.caption])).toEqual([
      [1, 'Yayla'],
      [3, 'Yayla'],
    ]);
    expect(result.current.pageCount).toBe(1);

    let ok = false;
    await act(async () => {
      ok = await result.current.exportPdf(TEXTS);
    });
    expect(ok).toBe(true);
    expect(mockDeps.share).toHaveBeenCalledWith('file:///etiket.pdf', 'Etiketler');
    expect(result.current.status).toBe('idle');
  });

  it('PDF üretilemezse durumu hataya çevirir', async () => {
    const created = setup();
    if (!created.ok) throw new Error('kovanlar eklenemedi');
    mockDeps.printToPdf.mockRejectedValueOnce(new Error('yazdırılamadı'));
    const { result } = await renderHook(() => useQrPrint([created.hives[0]!.id]));
    await waitFor(() => expect(result.current.labels).toHaveLength(1));

    await act(async () => {
      await result.current.exportPdf(TEXTS);
    });
    expect(result.current.status).toBe('failed');
  });
});
