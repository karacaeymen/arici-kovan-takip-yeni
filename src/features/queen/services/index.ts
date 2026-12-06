import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { createQueenService, type QueenService } from './QueenService';

// Kraliçe servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T2.5).

let service: QueenService | undefined;

export function getQueenService(): QueenService {
  if (!service) {
    const repositories = getRepositories(systemClock);
    service = createQueenService({
      queens: repositories.queens,
      hives: repositories.hives,
      createId: randomUUID,
      clock: systemClock,
    });
  }
  return service;
}

export type {
  QueenFormErrors,
  QueenFormValues,
  QueenHive,
  QueenSaveResult,
  QueenService,
  QueenSummary,
} from './QueenService';
