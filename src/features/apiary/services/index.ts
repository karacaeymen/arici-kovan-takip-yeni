import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { type ApiaryService, createApiaryService } from './ApiaryService';
import { type ApiaryStatsService, createApiaryStatsService } from './ApiaryStatsService';

// Arılık servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T2.2).

let service: ApiaryService | undefined;

export function getApiaryService(): ApiaryService {
  if (!service) {
    const repositories = getRepositories(systemClock);
    service = createApiaryService({
      apiaries: repositories.apiaries,
      businesses: repositories.businesses,
      hives: repositories.hives,
      createId: randomUUID,
      clock: systemClock,
    });
  }
  return service;
}

let statsService: ApiaryStatsService | undefined;

/** Arılık özet panelinin servisi (T3.7). */
export function getApiaryStatsService(): ApiaryStatsService {
  if (!statsService) {
    const repositories = getRepositories(systemClock);
    statsService = createApiaryStatsService({
      apiaries: repositories.apiaries,
      hives: repositories.hives,
      inspections: repositories.inspections,
      treatments: repositories.treatments,
      harvests: repositories.harvests,
      clock: systemClock,
    });
  }
  return statsService;
}

export {
  EMPTY_APIARY_FORM,
  toFormValues,
  type ApiaryFormErrors,
  type ApiaryFormValues,
  type ApiaryLocationValue,
  type ApiarySaveResult,
  type ApiaryService,
  type ApiaryTextError,
} from './ApiaryService';
export type { ApiaryStatsService } from './ApiaryStatsService';
