import { createRepositories } from '../data/repositories';
import { createFixedClock } from '../lib/clock';
import { createCalendarService } from '../services/calendar/CalendarService';

import { createApiary } from './apiary-mock';
import { TEST_USER } from './auth-mock';
import { IDS } from './domain-fixtures';
import { createTask } from './task-mock';
import { createTestDatabase } from './test-database';

// Takvim hook testleri (T4.7): bellek içi veritabanı üstünde gerçek takvim servisi. Bugün
// 25 Aralık 2026; işletme, "Yayla" arılığı ve 7 numaralı kovan hazırdır.

const strip = <T extends { createdAt: string; updatedAt: string; deletedAt: string | null }>({
  createdAt: _c,
  updatedAt: _u,
  deletedAt: _d,
  ...rest
}: T) => rest;

export function createCalendarTestService() {
  const clock = createFixedClock(new Date(2026, 11, 25, 9));
  const repos = createRepositories(createTestDatabase(), clock);
  repos.businesses.create({ id: IDS.business, ownerId: TEST_USER.id, name: 'Karaca Arıcılık' });
  repos.apiaries.create(strip(createApiary({ name: 'Yayla', climateProfileCode: 'karadeniz' })));
  repos.hives.create({
    id: IDS.hive,
    businessId: IDS.business,
    apiaryId: IDS.apiary,
    number: 7,
    name: null,
    status: 'active',
    notes: null,
  });
  const materializeBusiness = jest.fn();
  const triggers = new Set<() => void>();
  const service = createCalendarService({
    ...repos,
    materializer: { materializeBusiness },
    refreshTriggers: [
      (listener) => {
        triggers.add(listener);
        return () => triggers.delete(listener);
      },
    ],
    clock,
  });
  return {
    clock,
    service,
    materializeBusiness,
    triggers,
    addTask: (overrides: Parameters<typeof createTask>[0] = {}) =>
      repos.tasks.create(strip(createTask(overrides))),
  };
}
