import type { Queen } from '../domain/entities/queen';
import type { QueenFormView } from '../features/queen/hooks/useQueenForm';
import type { QueenHistoryView } from '../features/queen/hooks/useQueenHistory';
import type { QueenSummary } from '../features/queen/services';

import { IDS } from './domain-fixtures';
import { createHive } from './hive-mock';
import { createDictationView } from './dictation-mock';

// Kraliçe ekranı ve bileşen testleri (T2.5) için örnek kraliçe ve hook sonuçlarının sahteleri.

export function createQueen(overrides: Partial<Queen> = {}): Queen {
  return {
    id: IDS.record,
    businessId: IDS.business,
    hiveId: IDS.hive,
    birthYear: 2025,
    isMarked: true,
    origin: 'purchased',
    introducedOn: '2026-05-12',
    endedOn: null,
    endReason: null,
    notes: null,
    createdAt: '2026-06-15T09:00:00.000Z',
    updatedAt: '2026-06-15T09:00:00.000Z',
    deletedAt: null,
    ...overrides,
  };
}

/** 2026'da görülen 2025 doğumlu, işaretli (mavi) kraliçenin özeti. */
export function createQueenSummary(
  overrides: Partial<Omit<QueenSummary, 'queen'>> & { queen?: Partial<Queen> } = {},
): QueenSummary {
  const { queen, ...rest } = overrides;
  return {
    color: 'blue',
    yearColor: 'blue',
    yearLabel: '25',
    ageYears: 1,
    ...rest,
    queen: createQueen(queen),
  };
}

export function createQueenHistoryView(
  overrides: Partial<QueenHistoryView> = {},
): QueenHistoryView {
  return {
    loaded: true,
    hive: createHive({ number: 12 }),
    current: null,
    past: [],
    thisYearColor: 'white',
    endSheetVisible: false,
    failed: false,
    openEndSheet: jest.fn(),
    closeEndSheet: jest.fn(),
    endCurrent: jest.fn(),
    ...overrides,
  };
}

export function createQueenFormView(overrides: Partial<QueenFormView> = {}): QueenFormView {
  return {
    open: false,
    values: {
      birthYear: '',
      isMarked: false,
      origin: 'unknown',
      introducedOn: '15.06.2026',
      notes: '',
      previousEndReason: 'replaced',
    },
    errors: {},
    failed: false,
    ready: true,
    start: jest.fn(),
    cancel: jest.fn(),
    setBirthYear: jest.fn(),
    setMarked: jest.fn(),
    setOrigin: jest.fn(),
    setIntroducedOn: jest.fn(),
    setNotes: jest.fn(),
    dictation: createDictationView(),
    setPreviousEndReason: jest.fn(),
    submit: jest.fn(() => false),
    ...overrides,
  };
}
