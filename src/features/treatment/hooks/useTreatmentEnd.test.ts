import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import {
  createTreatmentService,
  TREATMENT_PRODUCTS_TABLE,
  type TreatmentService,
} from '../services/TreatmentService';

import { useTreatmentEnd } from './useTreatmentEnd';

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
let mockService: TreatmentService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services/TreatmentService'),
  getTreatmentService: () => mockService,
}));

const T0 = '2026-12-23T09:00:00Z';
const ENDED = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e09';

function setup() {
  const clock = createFixedClock(T0);
  const repos = createRepositories(createTestDatabase(), clock);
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
  const base = {
    businessId: IDS.business,
    hiveId: IDS.hive,
    productCode: 'rulamit_va',
    startedOn: '2026-12-20',
    dose: null,
    withdrawalDays: 30,
    notes: null,
  };
  repos.treatments.create({ ...base, id: IDS.record, endedOn: null });
  repos.treatments.create({ ...base, id: ENDED, endedOn: '2026-12-21' });
  mockService = createTreatmentService({
    treatments: repos.treatments,
    hives: repos.hives,
    businesses: repos.businesses,
    referenceCache: repos.referenceCache,
    clock,
    createId: () => 'unused',
  });
  return repos;
}

describe('useTreatmentEnd', () => {
  it('ilaçlamayı ve ürün adını yükler; bitiş bugünle başlar, önizler ve kaydeder', async () => {
    const repos = setup();
    const { result } = await renderHook(() => useTreatmentEnd(IDS.record));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    await waitFor(() => expect(result.current.productName).toBe('Rulamit-Va'));
    expect(result.current.treatment).toMatchObject({ id: IDS.record, startedOn: '2026-12-20' });
    expect(result.current.alreadyEnded).toBe(false);
    expect(result.current.values).toEqual({ endedOn: '23.12.2026' });
    expect(result.current.preview).toEqual({ kind: 'until', date: '22.01.2027' });

    await act(async () => result.current.setEndedOn('19.12.2026'));
    expect(result.current.preview).toBeNull();
    let ok = true;
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.errors).toEqual({ endedOn: 'before_start' });

    await act(async () => result.current.setEndedOn('22.12.2026'));
    expect(result.current.errors).toEqual({});
    expect(result.current.preview).toEqual({ kind: 'until', date: '21.01.2027' });
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(true);
    expect(repos.treatments.getById(IDS.record)?.endedOn).toBe('2026-12-22');
    expect(result.current.alreadyEnded).toBe(false);
  });

  it('bitiş günü girilmiş ya da olmayan kaydı söyler', async () => {
    setup();
    const ended = await renderHook(() => useTreatmentEnd(ENDED));
    await waitFor(() => expect(ended.result.current.loaded).toBe(true));
    expect(ended.result.current.alreadyEnded).toBe(true);

    const missing = await renderHook(() => useTreatmentEnd('yok'));
    await waitFor(() => expect(missing.result.current.loaded).toBe(true));
    expect(missing.result.current.treatment).toBeNull();
    expect(missing.result.current.preview).toBeNull();
  });

  it('beklenmedik hatada `failed` olur', async () => {
    setup();
    const { result } = await renderHook(() => useTreatmentEnd(IDS.record));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    jest.spyOn(mockService, 'end').mockImplementation(() => {
      throw new Error('disk dolu');
    });

    let ok = true;
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.failed).toBe(true);
    await act(async () => result.current.setEndedOn('22.12.2026'));
    expect(result.current.failed).toBe(false);
  });
});
