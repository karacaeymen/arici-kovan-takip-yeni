import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { createInspectionService, type InspectionService } from './InspectionService';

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
