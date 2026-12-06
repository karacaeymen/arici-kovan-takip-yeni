import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { createHiveService, type HiveService } from './HiveService';

// Kovan servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T2.3).

let service: HiveService | undefined;

export function getHiveService(): HiveService {
  if (!service) {
    const repositories = getRepositories(systemClock);
    service = createHiveService({
      hives: repositories.hives,
      apiaries: repositories.apiaries,
      businesses: repositories.businesses,
      createId: randomUUID,
      clock: systemClock,
    });
  }
  return service;
}

export {
  EMPTY_HIVE_FORM,
  type HiveApiary,
  type HiveBulkResult,
  type HiveFormErrors,
  type HiveFormValues,
  type HiveRangeValues,
  type HiveSaveResult,
  type HiveService,
} from './HiveService';
export {
  countHivesByStatus,
  DEFAULT_HIVE_FILTER,
  filterHives,
  HIVE_STATUS_FILTERS,
  type HiveFilter,
  type HiveStatusFilter,
} from '../../../domain/hive/hive-filter';
export {
  BULK_HIVE_MAX,
  type HiveNumberError,
  type HiveRangeErrors,
} from '../../../domain/hive/hive-numbering';
