import type { Hive } from '../domain/entities/hive';
import type { BulkHiveCreateView } from '../features/hive/hooks/useBulkHiveCreate';
import type { HiveFormView } from '../features/hive/hooks/useHiveForm';

import { IDS } from './domain-fixtures';

// Kovan ekranı ve bileşen testleri (T2.3) için örnek kovan ve hook sonuçlarının sahteleri.

export function createHive(overrides: Partial<Hive> = {}): Hive {
  return {
    id: IDS.hive,
    businessId: IDS.business,
    apiaryId: IDS.apiary,
    number: 1,
    name: null,
    status: 'active',
    notes: null,
    createdAt: '2026-12-05T09:00:00.000Z',
    updatedAt: '2026-12-05T09:00:00.000Z',
    deletedAt: null,
    ...overrides,
  };
}

export function createHiveFormView(overrides: Partial<HiveFormView> = {}): HiveFormView {
  return {
    values: { number: '1', name: '', notes: '' },
    errors: {},
    failed: false,
    ready: true,
    setNumber: jest.fn(),
    setName: jest.fn(),
    setNotes: jest.fn(),
    submit: jest.fn(() => null),
    ...overrides,
  };
}

export function createBulkHiveView(
  overrides: Partial<BulkHiveCreateView> = {},
): BulkHiveCreateView {
  return {
    values: { from: '1', to: '' },
    errors: {},
    failed: false,
    ready: true,
    count: null,
    max: 100,
    setFrom: jest.fn(),
    setTo: jest.fn(),
    submit: jest.fn(() => null),
    ...overrides,
  };
}
