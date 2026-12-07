import type { Hive } from '../domain/entities/hive';
import type { BulkHiveCreateView } from '../features/hive/hooks/useBulkHiveCreate';
import type { HiveListView } from '../features/hive/hooks/useHiveList';
import type { HiveSelectionView } from '../features/hive/hooks/useHiveSelection';
import type { HiveFormView } from '../features/hive/hooks/useHiveForm';

import { IDS } from './domain-fixtures';
import { createDictationView } from './dictation-mock';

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
    dictation: createDictationView(),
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

export function createHiveListView(overrides: Partial<HiveListView> = {}): HiveListView {
  const items = overrides.items ?? [];
  return {
    loaded: true,
    items,
    total: items.length,
    statusCounts: { all: items.length, active: items.length, dead: 0, sold: 0, merged: 0 },
    apiaryName: null,
    query: '',
    status: 'active',
    setQuery: jest.fn(),
    setStatus: jest.fn(),
    ...overrides,
  };
}

export function createHiveSelectionView(
  overrides: Partial<HiveSelectionView> = {},
): HiveSelectionView {
  return {
    selecting: false,
    selectedIds: [],
    isSelected: jest.fn(() => false),
    failed: false,
    sheetVisible: false,
    start: jest.fn(),
    toggle: jest.fn(),
    cancel: jest.fn(),
    selectAll: jest.fn(),
    openStatusSheet: jest.fn(),
    closeStatusSheet: jest.fn(),
    applyStatus: jest.fn(),
    ...overrides,
  };
}
