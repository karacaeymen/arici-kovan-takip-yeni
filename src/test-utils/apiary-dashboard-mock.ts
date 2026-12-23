import type { ApiaryRecords } from '../domain/apiary/apiary-stats';
import type { Harvest } from '../domain/entities/harvest';
import type { Hive } from '../domain/entities/hive';
import type { Inspection } from '../domain/entities/inspection';
import type { Treatment } from '../domain/entities/treatment';

import { IDS, SYNC_META } from './domain-fixtures';

// Arılık özet paneli (T3.7) testleri için kısa kayıt üreticileri. Kovan kimliği `hive-<numara>`.

export const hiveId = (number: number) => `hive-${number}`;

export function dashboardHive(number: number, overrides: Partial<Hive> = {}): Hive {
  return {
    id: hiveId(number),
    businessId: IDS.business,
    apiaryId: IDS.apiary,
    number,
    name: null,
    status: 'active',
    notes: null,
    ...SYNC_META,
    ...overrides,
  };
}

export function dashboardInspection(
  number: number,
  inspectedAt: string,
  overrides: Partial<Inspection> = {},
): Inspection {
  return {
    id: `inspection-${number}-${inspectedAt}`,
    businessId: IDS.business,
    hiveId: hiveId(number),
    sessionId: null,
    inspectedAt,
    beeFrames: null,
    broodFrames: null,
    honeyFrames: null,
    queenStatus: 'seen',
    varroaMethod: null,
    varroaMiteCount: null,
    varroaSampleSize: null,
    temperament: null,
    notes: null,
    ...SYNC_META,
    ...overrides,
  };
}

/** Alkol yıkamayla ölçülmüş varroa: 300 arıda `mites` akar. */
export const varroaSample = (mites: number): Partial<Inspection> => ({
  varroaMethod: 'alcohol_wash',
  varroaMiteCount: mites,
  varroaSampleSize: 300,
});

export function dashboardTreatment(
  number: number,
  startedOn: string,
  overrides: Partial<Treatment> = {},
): Treatment {
  return {
    id: `treatment-${number}-${startedOn}`,
    businessId: IDS.business,
    hiveId: hiveId(number),
    productCode: 'amitraz-strip',
    startedOn,
    endedOn: null,
    dose: null,
    withdrawalDays: 14,
    notes: null,
    ...SYNC_META,
    ...overrides,
  };
}

export function dashboardHarvest(
  number: number,
  harvestedOn: string,
  weightKg: number | null,
): Harvest {
  return {
    id: `harvest-${number}-${harvestedOn}`,
    businessId: IDS.business,
    hiveId: hiveId(number),
    harvestedOn,
    frameCount: weightKg === null ? 4 : null,
    weightKg,
    withdrawalWarningAcknowledged: false,
    notes: null,
    ...SYNC_META,
  };
}

export function apiaryRecords(overrides: Partial<ApiaryRecords> = {}): ApiaryRecords {
  return { hives: [], inspections: [], treatments: [], harvests: [], ...overrides };
}
