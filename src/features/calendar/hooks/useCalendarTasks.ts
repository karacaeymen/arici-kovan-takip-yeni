import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';

import type { CalendarViewKind } from '../../../domain/calendar/calendar-grid';
import type { Apiary } from '../../../domain/entities/apiary';
import type { Hive } from '../../../domain/entities/hive';
import type { Task } from '../../../domain/entities/task';
import { getAuthService } from '../../../services/auth';
import { getCalendarService } from '../../../services/calendar';

// Takvim sekmesi (TODO.md T4.7): Screen → hook → CalendarService.watch*() → Repository. Seçili
// görünüm ve gün burada durur; dönemin içeriği servisten gelir. Sekme açıkken görevler
// `startRefreshing` ile üretilir; gün elle seçilmediyse takvim bugünü izler.

export function useCalendarTasks() {
  const service = getCalendarService();
  const auth = getAuthService();
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const ownerId = user?.id ?? '';
  const businessQuery = useMemo(() => service.watchBusinesses(ownerId), [service, ownerId]);
  const businesses = useLiveQuery(businessQuery, [ownerId]);
  const businessId = businesses.data[0]?.id ?? '';
  const taskQuery = useMemo(() => service.watchTasks(businessId), [service, businessId]);
  const tasks = useLiveQuery(taskQuery, [businessId]);
  const apiaryQuery = useMemo(() => service.watchApiaries(businessId), [service, businessId]);
  const apiaries = useLiveQuery(apiaryQuery, [businessId]);
  const hiveQuery = useMemo(() => service.watchHives(businessId), [service, businessId]);
  const hives = useLiveQuery(hiveQuery, [businessId]);

  const [today, setToday] = useState(() => service.today());
  const [view, setView] = useState<CalendarViewKind>('week');
  const [picked, setPicked] = useState<string | null>(null);
  const date = picked ?? today;

  useFocusEffect(
    useCallback(() => {
      if (!businessId) return;
      return service.startRefreshing(businessId, () => setToday(service.today()));
    }, [service, businessId]),
  );

  const agenda = useMemo(
    () =>
      service.agenda(
        {
          tasks: tasks.data as Task[],
          apiaries: apiaries.data as Apiary[],
          hives: hives.data as Hive[],
        },
        today,
      ),
    [service, tasks.data, apiaries.data, hives.data, today],
  );
  const page = useMemo(() => service.page(agenda, view, date), [service, agenda, view, date]);

  return {
    loaded: [businesses, tasks, apiaries, hives].every((result) => result.updatedAt !== undefined),
    overdue: agenda.overdue,
    page,
    /** Bugün gösterilen dönemin içinde mi. */
    showsToday: service.contains(view, date, today),
    /** Görünümü değiştirir; gün verilirse o günü açar. */
    open: (nextView: CalendarViewKind, day?: string) => {
      setView(nextView);
      if (day) setPicked(day);
    },
    step: (step: number) => setPicked(service.shift(view, date, step)),
    goToday: () => setPicked(null),
  };
}

export type CalendarTasksView = ReturnType<typeof useCalendarTasks>;
