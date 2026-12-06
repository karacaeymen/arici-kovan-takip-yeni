import { getReferenceContentClient } from '../../data/api/reference-content.client';
import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';

import {
  createReferenceContentService,
  type ReferenceContentService,
} from './ReferenceContentService';

// Referans içerik servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T4.1). Sürüm kontrolü
// her başarılı senkrondan sonra yapılır (`src/services/sync/index.ts` → `afterSync`).

let service: ReferenceContentService | undefined;

export function getReferenceContentService(): ReferenceContentService {
  service ??= createReferenceContentService({
    client: getReferenceContentClient(),
    cache: getRepositories(systemClock).referenceCache,
    clock: systemClock,
  });
  return service;
}

export type { CachedReferenceItem } from '../../data/repositories';
export type { ReferenceContentService, ReferenceRefreshResult } from './ReferenceContentService';
