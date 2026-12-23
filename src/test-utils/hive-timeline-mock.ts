import type { Feeding } from '../domain/entities/feeding';
import type { Harvest } from '../domain/entities/harvest';
import type { Inspection } from '../domain/entities/inspection';
import type { Queen } from '../domain/entities/queen';
import type { Relocation } from '../domain/entities/relocation';
import type { Treatment } from '../domain/entities/treatment';
import type { HiveTimelineView } from '../features/hive/hooks/useHiveTimeline';

import { IDS } from './domain-fixtures';
import { createHive } from './hive-mock';

// Kovan detayı ve zaman çizelgesi testleri (T3.6) için örnek kayıtlar ve hook sonucu. Zaman
// damgaları gün ortasıdır (UTC 12:00): her saat diliminde yerel gün aynıdır.

const meta = (id: string, createdAt = '2026-06-01T12:00:00.000Z') => ({
  id,
  businessId: IDS.business,
  hiveId: IDS.hive,
  createdAt,
  updatedAt: createdAt,
  deletedAt: null,
});

export function createInspection(overrides: Partial<Inspection> = {}): Inspection {
  return {
    ...meta('insp-1'),
    sessionId: null,
    inspectedAt: '2026-06-01T12:00:00.000Z',
    beeFrames: 8,
    broodFrames: 5,
    honeyFrames: 2,
    queenStatus: 'eggs_seen',
    varroaMethod: null,
    varroaMiteCount: null,
    varroaSampleSize: null,
    temperament: 'calm',
    notes: null,
    ...overrides,
  };
}

export function createTreatment(overrides: Partial<Treatment> = {}): Treatment {
  return {
    ...meta('treat-1'),
    productCode: 'Oksalik asit',
    startedOn: '2026-06-01',
    endedOn: '2026-06-03',
    dose: null,
    withdrawalDays: 14,
    notes: null,
    ...overrides,
  };
}

export function createFeeding(overrides: Partial<Feeding> = {}): Feeding {
  return {
    ...meta('feed-1'),
    fedOn: '2026-06-01',
    feedType: 'sugar_syrup',
    amount: 1.5,
    unit: 'l',
    notes: null,
    ...overrides,
  };
}

export function createHarvest(overrides: Partial<Harvest> = {}): Harvest {
  return {
    ...meta('harv-1'),
    harvestedOn: '2026-06-01',
    frameCount: 6,
    weightKg: 12.5,
    withdrawalWarningAcknowledged: false,
    notes: null,
    ...overrides,
  };
}

export function createRelocation(overrides: Partial<Relocation> = {}): Relocation {
  return {
    ...meta('reloc-1'),
    fromApiaryId: IDS.apiary,
    toApiaryId: IDS.apiary2,
    movedAt: '2026-06-01T12:00:00.000Z',
    notes: null,
    ...overrides,
  };
}

export function createQueen(overrides: Partial<Queen> = {}): Queen {
  return {
    ...meta('queen-1'),
    birthYear: 2025,
    isMarked: true,
    origin: 'purchased',
    introducedOn: '2026-05-12',
    endedOn: null,
    endReason: null,
    notes: null,
    ...overrides,
  };
}

export function createHiveTimelineView(
  overrides: Partial<HiveTimelineView> = {},
): HiveTimelineView {
  return {
    loaded: true,
    hive: createHive({ number: 12, name: 'Ana kovan' }),
    apiaryName: 'Yayla',
    overview: { queen: null, lastInspection: null, withdrawal: null },
    events: [],
    ...overrides,
  };
}
