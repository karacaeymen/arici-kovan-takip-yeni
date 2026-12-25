import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';
import { getTaskMaterializerService } from '../calendar';
import { getLocalNotificationService } from '../notifications';
import { getSyncCoordinator } from '../sync';
import { getClientWeatherService } from '../weather';

import { type BackgroundTaskService, createBackgroundTaskService } from './BackgroundTaskService';

// Arka plan zincirinin gerçek adımlarla kurulduğu yer (TODO.md T5.7). Sıra önemlidir: önce
// sunucudaki değişiklikler iner, sonra arılıkların hava tahmini yenilenir (hava kuralları, T5.3),
// sonra takvim görevleri güncel veriyle üretilir, en son hatırlatmalar güncel görevlere göre kurulur.

let service: BackgroundTaskService | undefined;

export function getBackgroundTaskService(): BackgroundTaskService {
  service ??= createBackgroundTaskService({
    clock: systemClock,
    steps: [
      // Senkron hiç fırlatmaz; sonucu (çevrimdışı, hata) `syncStore`'a yazar.
      { name: 'sync', run: () => getSyncCoordinator().sync() },
      // Hiç fırlatmaz; çevrimdışıyken son tahmin kalır. Sunucunun önbelleği tazeyse istek atılmaz.
      {
        name: 'weather',
        run: () => {
          const repositories = getRepositories(systemClock);
          const apiaryIds = repositories.businesses
            .query()
            .all()
            .flatMap(({ id }) => repositories.apiaries.listByBusiness(id))
            .map((apiary) => apiary.id);
          return getClientWeatherService().refreshAll(apiaryIds);
        },
      },
      {
        name: 'calendar',
        run: () => {
          const materializer = getTaskMaterializerService();
          for (const { id } of getRepositories(systemClock).businesses.query().all()) {
            materializer.materializeBusiness(id);
          }
        },
      },
      { name: 'notifications', run: () => getLocalNotificationService().reschedule() },
    ],
  });
  return service;
}

export type {
  BackgroundRunResult,
  BackgroundTaskService,
  StepResult,
} from './BackgroundTaskService';
