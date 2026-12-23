import { randomUUID } from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { createInspectionService, type InspectionService } from './InspectionService';
import {
  createInspectionSessionService,
  type InspectionSessionService,
} from './InspectionSessionService';
import { createInspectionSessionStore } from './inspectionSessionStore';

// Denetim servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T3.1).

let service: InspectionService | undefined;

export function getInspectionService(): InspectionService {
  service ??= createInspectionService({
    inspections: repositories().inspections,
    hives: repositories().hives,
    createId: randomUUID,
    clock: systemClock,
  });
  return service;
}

let sessionService: InspectionSessionService | undefined;

/** Toplu denetim oturumu (T3.2); oturum telefonda `expo-sqlite/kv-store`'da saklanır. */
export function getInspectionSessionService(): InspectionSessionService {
  sessionService ??= createInspectionSessionService({
    store: createInspectionSessionStore(Storage),
    hives: repositories().hives,
    inspections: repositories().inspections,
    createId: randomUUID,
    clock: systemClock,
  });
  return sessionService;
}

const repositories = () => getRepositories(systemClock);

export {
  DEFAULT_VARROA_SAMPLE,
  EMPTY_INSPECTION_FORM,
  type CountError,
  type InspectionFormErrors,
  type InspectionFormValues,
  type InspectionHive,
  type InspectionSaveResult,
  type InspectionService,
  type VarroaSummary,
} from './InspectionService';
export type {
  GoToResult,
  InspectionSessionService,
  SessionProgress,
  StartSessionResult,
  SummaryRow,
} from './InspectionSessionService';
export type { InspectionSession } from './inspectionSessionStore';
