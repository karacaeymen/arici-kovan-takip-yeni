import type { ApiaryRepository } from '../../data/repositories/ApiaryRepository';
import type { BusinessRepository } from '../../data/repositories/BusinessRepository';
import type { HiveRepository } from '../../data/repositories/HiveRepository';
import type { TaskRepository } from '../../data/repositories/TaskRepository';
import {
  type Agenda,
  agendaPage,
  type AgendaRecords,
  type AgendaTask,
  buildAgenda,
  isOpenTask,
  SNOOZE_DAYS,
  snoozeDateOf,
  toAgendaTasks,
} from '../../domain/calendar/agenda';
import { isInPeriod, shiftDate } from '../../domain/calendar/calendar-grid';
import type { Task } from '../../domain/entities/task';
import { calendarDateOf, type CalendarDate } from '../../domain/shared/timestamps';
import type { Clock } from '../../lib/clock';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

import type { TaskMaterializerService } from './TaskMaterializerService';

// Takvim servisi (TODO.md T4.7): Takvim sekmesi, görev detayı ve Ana Sayfa'daki bugünün görevleri
// buradan okur; tamamlama, erteleme ve kapatma buradadır. Görevleri kural motoru üretir
// (`TaskMaterializerService`); ekran açıkken üretimi `startRefreshing` tetikler.

export interface CalendarServiceDeps {
  businesses: Pick<BusinessRepository, 'watchByOwner'>;
  tasks: Pick<TaskRepository, 'watchByBusiness' | 'watchById' | 'getById' | 'update'>;
  apiaries: Pick<ApiaryRepository, 'watchByBusiness' | 'watchById'>;
  hives: Pick<HiveRepository, 'watchByBusiness' | 'watchById'>;
  materializer: Pick<TaskMaterializerService, 'materializeBusiness'>;
  /** Ekran açıkken görevlerin yeniden üretileceği anlar (uygulama öne geldi, senkron bitti). */
  refreshTriggers: readonly ((listener: () => void) => () => void)[];
  clock: Clock;
}

export interface SnoozeOption {
  days: number;
  /** Görevin yeni günü. */
  date: CalendarDate;
}

export function createCalendarService(deps: CalendarServiceDeps) {
  const today = () => calendarDateOf(deps.clock.now());

  const requireTask = (id: string): Task => {
    const task = deps.tasks.getById(id);
    if (!task) throw new Error(`Görev bulunamadı: ${id}`);
    return task;
  };

  // Canlı sorgular sarılmaz: `withServiceErrors` thenable sonucu Promise'e çevirir.
  const queries = {
    watchBusinesses: (ownerId: string) => deps.businesses.watchByOwner(ownerId),
    watchTasks: (businessId: string) => deps.tasks.watchByBusiness(businessId),
    watchTask: (id: string) => deps.tasks.watchById(id),
    watchApiaries: (businessId: string) => deps.apiaries.watchByBusiness(businessId),
    watchApiary: (id: string) => deps.apiaries.watchById(id),
    watchHives: (businessId: string) => deps.hives.watchByBusiness(businessId),
    watchHive: (id: string) => deps.hives.watchById(id),
  };

  const commands = withServiceErrors(
    {
      /** Cihazın yerel saatine göre bugün. */
      today,
      /** Görevleri günlere dağıtır; `day` ekranın gösterdiği bugündür. */
      agenda: (records: AgendaRecords, day: CalendarDate): Agenda => buildAgenda(records, day),
      /** Bugün bakılacak açık görevler: önce günü geçmiş olanlar, sonra bugünküler. */
      dueTasks(records: AgendaRecords, day: CalendarDate): AgendaTask[] {
        const agenda = buildAgenda(records, day);
        return [...agenda.overdue, ...(agenda.byDay.get(day) ?? []).filter(isOpenTask)];
      },
      /** Seçili görünümün içeriği; `shift` bir dönem ilerletir, `contains` günün dönemde olup olmadığı. */
      page: agendaPage,
      shift: shiftDate,
      contains: isInPeriod,
      /** Tek görev, yer adları ve gecikme bilgisiyle. */
      describe: (records: AgendaRecords): AgendaTask | null =>
        toAgendaTasks(records, today())[0] ?? null,
      snoozeOptions: (task: Task): SnoozeOption[] =>
        SNOOZE_DAYS.map((days) => ({ days, date: snoozeDateOf(task, days, today()) })),

      complete(id: string): Task {
        const task = requireTask(id);
        if (task.status === 'done') return task;
        return deps.tasks.update(id, {
          status: 'done',
          completedAt: deps.clock.now().toISOString(),
          snoozedUntil: null,
        });
      },

      /** Tamamlamayı ya da kapatmayı geri alır: görev ilk günüyle yeniden bekler. */
      reopen(id: string): Task {
        requireTask(id);
        return deps.tasks.update(id, { status: 'pending', completedAt: null, snoozedUntil: null });
      },

      /** Açık görevi `days` gün erteler; günü geçmiş görevde bugünden sayılır. */
      snooze(id: string, days: number): Task {
        const task = requireTask(id);
        if (!isOpenTask(task)) throw new Error(`Açık olmayan görev ertelenemez: ${id}`);
        return deps.tasks.update(id, {
          status: 'snoozed',
          completedAt: null,
          snoozedUntil: snoozeDateOf(task, days, today()),
        });
      },

      /** Öneriyi kapatır: takvimden kalkar ve kural motoru aynı öneriyi yeniden açmaz. */
      dismiss(id: string): Task {
        requireTask(id);
        return deps.tasks.update(id, {
          status: 'dismissed',
          completedAt: null,
          snoozedUntil: null,
        });
      },

      /**
       * Ekran açıkken görevleri güncel tutar: hemen, uygulama öne gelince ve her başarılı
       * senkrondan sonra üretir, ardından `onRefresh`'i çağırır (gün değişmiş olabilir). Üretim
       * hatası ekranı durdurmaz; `TaskMaterializerService` hatayı zaten bildirir.
       */
      startRefreshing(businessId: string, onRefresh: () => void): () => void {
        const refresh = () => {
          try {
            deps.materializer.materializeBusiness(businessId);
          } catch {
            // Bildirildi; ekran mevcut görevlerle çalışmaya devam eder.
          }
          onRefresh();
        };
        refresh();
        const stops = deps.refreshTriggers.map((subscribe) => subscribe(refresh));
        return () => stops.forEach((stop) => stop());
      },
    },
    { feature: 'calendar' },
  );

  return { ...queries, ...commands };
}

export type CalendarService = ReturnType<typeof createCalendarService>;
