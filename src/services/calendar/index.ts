import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';

import {
  createTaskMaterializerService,
  type TaskMaterializerService,
} from './TaskMaterializerService';

// Görev üretim servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T4.6). Ne zaman
// çalışacağına çağıran karar verir (takvim ekranı açılınca, senkron sonrası; T4.7).

let service: TaskMaterializerService | undefined;

export function getTaskMaterializerService(): TaskMaterializerService {
  service ??= createTaskMaterializerService({
    ...getRepositories(systemClock),
    createId: randomUUID,
    clock: systemClock,
  });
  return service;
}

export type { MaterializeResult, TaskMaterializerService } from './TaskMaterializerService';
