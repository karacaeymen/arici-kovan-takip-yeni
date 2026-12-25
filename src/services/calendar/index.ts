import { randomUUID } from 'expo-crypto';

import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';
import { getWeatherSignalService } from '../weather';

import {
  createTaskMaterializerService,
  type TaskMaterializerService,
} from './TaskMaterializerService';

// Görev üretim servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T4.6). Ne zaman
// çalışacağına çağıran karar verir (takvim ekranı açılınca, senkron sonrası; T4.7). Hava kuralları
// telefondaki son tahmini okur (T5.3); tahmini yenilemek `getClientWeatherService().refresh`'tir.

let service: TaskMaterializerService | undefined;

export function getTaskMaterializerService(): TaskMaterializerService {
  service ??= createTaskMaterializerService({
    ...getRepositories(systemClock),
    createId: randomUUID,
    clock: systemClock,
    weather: getWeatherSignalService(),
  });
  return service;
}

export type { MaterializeResult, TaskMaterializerService } from './TaskMaterializerService';
