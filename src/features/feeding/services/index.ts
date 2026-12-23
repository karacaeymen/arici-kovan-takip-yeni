import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { createFeedingService, type FeedingService } from './FeedingService';

// Besleme servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T3.4).

let service: FeedingService | undefined;

export function getFeedingService(): FeedingService {
  if (!service) {
    const repositories = getRepositories(systemClock);
    service = createFeedingService({
      feedings: repositories.feedings,
      hives: repositories.hives,
      businesses: repositories.businesses,
      createId: randomUUID,
      clock: systemClock,
    });
  }
  return service;
}

export type {
  FeedingFormErrors,
  FeedingFormValues,
  FeedingHive,
  FeedingSaveResult,
  FeedingService,
  FeedingTotal,
} from './FeedingService';
