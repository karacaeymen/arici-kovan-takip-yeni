import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import type { Hive } from '../../../domain/entities/hive';
import type { Task } from '../../../domain/entities/task';
import { getAuthService } from '../../../services/auth';
import { getCalendarService } from '../../../services/calendar';

// Ana Sayfa'daki bugünün görevleri (TODO.md T4.7): Screen → hook → CalendarService.watch*() →
// Repository. Ana Sayfa açıkken görevler `startRefreshing` ile üretilir ve gün izlenir.

export function useTodayTasks() {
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

  useFocusEffect(
    useCallback(() => {
      if (!businessId) return;
      return service.startRefreshing(businessId, () => setToday(service.today()));
    }, [service, businessId]),
  );

  const due = useMemo(
    () =>
      service.dueTasks(
        {
          tasks: tasks.data as Task[],
          apiaries: apiaries.data as Apiary[],
          hives: hives.data as Hive[],
        },
        today,
      ),
    [service, tasks.data, apiaries.data, hives.data, today],
  );

  return {
    loaded: [businesses, tasks, apiaries, hives].every((result) => result.updatedAt !== undefined),
    /** Bugünün ve günü geçmiş açık görevler. */
    tasks: due,
  };
}

export type TodayTasksView = ReturnType<typeof useTodayTasks>;
