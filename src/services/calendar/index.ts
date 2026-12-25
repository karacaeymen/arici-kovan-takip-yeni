import { randomUUID } from 'expo-crypto';
import { AppState } from 'react-native';

import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';
import { syncStore } from '../sync';
import { getWeatherSignalService } from '../weather';

import { type CalendarService, createCalendarService } from './CalendarService';
import {
  createTaskMaterializerService,
  type TaskMaterializerService,
} from './TaskMaterializerService';

// Takvim servislerinin gerçek bağımlılıklarla kurulduğu yer: görev üretimi (TODO.md T4.6) ve takvim
// ekranları (T4.7). Üretim, takvim ya da Ana Sayfa açıkken `CalendarService.startRefreshing` ile,
// uygulama kapalıyken arka plan görevinde (T5.7) çalışır. Hava kuralları telefondaki son tahmini
// okur (T5.3); tahmini yenilemek `getClientWeatherService().refresh`'tir.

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

let calendarService: CalendarService | undefined;

/** Takvim ekranlarının ve Ana Sayfa'daki bugünün görevlerinin servisi (T4.7). */
export function getCalendarService(): CalendarService {
  if (!calendarService) {
    const repositories = getRepositories(systemClock);
    calendarService = createCalendarService({
      businesses: repositories.businesses,
      tasks: repositories.tasks,
      apiaries: repositories.apiaries,
      hives: repositories.hives,
      materializer: getTaskMaterializerService(),
      refreshTriggers: [
        (listener) => {
          const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') listener();
          });
          return () => subscription.remove();
        },
        (listener) => {
          let last = syncStore.getSnapshot().lastSyncedAt;
          return syncStore.subscribe(({ lastSyncedAt }) => {
            if (lastSyncedAt === last) return;
            last = lastSyncedAt;
            listener();
          });
        },
      ],
      clock: systemClock,
    });
  }
  return calendarService;
}

export type { CalendarService, SnoozeOption } from './CalendarService';
export type { MaterializeResult, TaskMaterializerService } from './TaskMaterializerService';
