import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { createHarvestService, type HarvestService } from './HarvestService';

// Bal sağımı servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T3.5).

let service: HarvestService | undefined;

export function getHarvestService(): HarvestService {
  if (!service) {
    const repositories = getRepositories(systemClock);
    service = createHarvestService({
      harvests: repositories.harvests,
      treatments: repositories.treatments,
      hives: repositories.hives,
      businesses: repositories.businesses,
      createId: randomUUID,
      clock: systemClock,
    });
  }
  return service;
}

export type {
  HarvestConflict,
  HarvestFormErrors,
  HarvestFormValues,
  HarvestHive,
  HarvestSaveResult,
  HarvestService,
} from './HarvestService';
