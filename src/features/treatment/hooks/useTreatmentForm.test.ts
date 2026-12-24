import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import {
  createTreatmentService,
  TREATMENT_PRODUCTS_TABLE,
  type TreatmentService,
} from '../services/TreatmentService';

import { useTreatmentForm } from './useTreatmentForm';

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
let mockService: TreatmentService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services/TreatmentService'),
  getTreatmentService: () => mockService,
}));
const mockAuth = createAuthServiceMock({ status: 'signedIn', user: TEST_USER });
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);

const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';
const HIVE3 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e09';
const T0 = '2026-12-23T09:00:00Z';

function setup() {
  const clock = createFixedClock(T0);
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
  for (const [id, number] of [
    [IDS.hive, 1],
    [HIVE2, 2],
    [HIVE3, 3],
  ] as const) {
    repos.hives.create({
      id,
      businessId: IDS.business,
      apiaryId: IDS.apiary,
      number,
      name: null,
      status: 'active',
      notes: null,
    });
  }
  repos.referenceCache.save(
    TREATMENT_PRODUCTS_TABLE,
    1,
    [
      {
        code: 'rulamit_va',
        sortOrder: 1,
        data: { name: 'Rulamit-Va', withdrawalDays: 30, reviewStatus: 'verified' },
      },
    ],
    T0,
  );
  let next = 0;
  mockService = createTreatmentService({
    treatments: repos.treatments,
    hives: repos.hives,
    businesses: repos.businesses,
    referenceCache: repos.referenceCache,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  return repos;
}

describe('useTreatmentForm', () => {
  it('seçilen kovanları ve ürünleri yükler; ürünün arınma süresini kopyalar ve kaydeder', async () => {
    const repos = setup();
    const ids = [IDS.hive, HIVE3];
    const { result } = await renderHook(() => useTreatmentForm(ids));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    await waitFor(() => expect(result.current.products).toHaveLength(1));
    expect(result.current.numbers).toEqual([1, 3]);
    expect(result.current.values.startedOn).toBe('23.12.2026');

    let ok = true;
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.errors).toEqual({ productCode: 'required', withdrawalDays: 'required' });

    await act(async () => result.current.selectProduct(result.current.products[0]!));
    expect(result.current.values).toMatchObject({
      productCode: 'rulamit_va',
      productName: 'Rulamit-Va',
      withdrawalDays: '30',
    });
    expect(result.current.errors).toEqual({});
    expect(result.current.preview).toEqual({ kind: 'until', date: '22.01.2027' });

    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(true);
    expect(repos.treatments.listByHive(HIVE3)).toEqual([
      expect.objectContaining({ productCode: 'rulamit_va', withdrawalDays: 30 }),
    ]);
    expect(repos.treatments.listByHive(HIVE2)).toEqual([]);
  });

  it('ürün adı elle yazılabilir', async () => {
    setup();
    const ids = [IDS.hive];
    const { result } = await renderHook(() => useTreatmentForm(ids));
    await waitFor(() => expect(result.current.loaded).toBe(true));

    await act(async () => result.current.setProductText('Oksalik asit'));
    expect(result.current.values).toMatchObject({ productCode: 'Oksalik asit', productName: null });
  });
});
