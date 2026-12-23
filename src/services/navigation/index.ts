import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';
import { getAuthService } from '../auth';

import {
  createDeepLinkRoutingService,
  type DeepLinkRoutingService,
} from './DeepLinkRoutingService';

// Yönlendirme servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T2.8).

let service: DeepLinkRoutingService | undefined;

export function getDeepLinkRoutingService(): DeepLinkRoutingService {
  if (!service) {
    const { hives, businesses } = getRepositories(systemClock);
    service = createDeepLinkRoutingService({
      hives,
      businesses,
      getOwnerId: () => getAuthService().getSnapshot().user?.id ?? null,
    });
  }
  return service;
}

export type { QrRoute, QrRouteError } from './DeepLinkRoutingService';
