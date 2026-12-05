import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { type ApiaryService, createApiaryService } from './ApiaryService';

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
