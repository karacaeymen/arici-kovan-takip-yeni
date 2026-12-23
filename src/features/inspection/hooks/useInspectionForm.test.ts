import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { createInspectionService, type InspectionService } from '../services/InspectionService';

import { useInspectionForm } from './useInspectionForm';

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
let mockService: InspectionService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services/InspectionService'),
  getInspectionService: () => mockService,
}));

function setup() {
  const clock = createFixedClock('2026-12-23T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  repos.hives.create({
    id: IDS.hive,
    businessId: IDS.business,
    apiaryId: IDS.apiary,
    number: 4,
    name: null,
    status: 'active',
    notes: null,
  });
  mockService = createInspectionService({
    inspections: repos.inspections,
    hives: repos.hives,
    clock,
    createId: () => '00000000-0000-4000-8000-000000000001',
  });
  return repos;
}

describe('useInspectionForm', () => {
  it('kovanı yükler, örnekli yöntemde örnek sayısı önerir, oranı hesaplar ve kaydeder', async () => {
    const repos = setup();
    const { result } = await renderHook(() => useInspectionForm(IDS.hive));
    await waitFor(() => expect(result.current.hive?.number).toBe(4));

    let ok = true;
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.errors).toEqual({ form: 'empty' });

    await act(async () => result.current.setVarroaMethod('alcohol_wash'));
    expect(result.current.values.varroaSampleSize).toBe('300');
    expect(result.current.errors).toEqual({});
    await act(async () => result.current.change({ varroaMiteCount: '6', beeFrames: 7 }));
    expect(result.current.varroa).toEqual({ ratePercent: 2, level: 'moderate' });

    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(true);
    expect(repos.inspections.listByHive(IDS.hive)[0]).toMatchObject({
      beeFrames: 7,
      varroaMiteCount: 6,
      varroaSampleSize: 300,
    });
  });
});
