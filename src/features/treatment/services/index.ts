import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { createTreatmentService, type TreatmentService } from './TreatmentService';

// İlaçlama servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T3.3).

let service: TreatmentService | undefined;

export function getTreatmentService(): TreatmentService {
  if (!service) {
    const repositories = getRepositories(systemClock);
    service = createTreatmentService({
      treatments: repositories.treatments,
      hives: repositories.hives,
      businesses: repositories.businesses,
      referenceCache: repositories.referenceCache,
      createId: randomUUID,
      clock: systemClock,
    });
  }
  return service;
}

export {
  TREATMENT_PRODUCTS_TABLE,
  type TreatmentEndErrors,
  type TreatmentEndResult,
  type TreatmentEndValues,
  type TreatmentFormErrors,
  type TreatmentFormValues,
  type TreatmentHive,
  type TreatmentProduct,
  type TreatmentSaveResult,
  type TreatmentService,
  type WithdrawalPreview,
} from './TreatmentService';
