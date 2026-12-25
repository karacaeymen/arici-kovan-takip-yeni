import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import type { Hive } from '../../../domain/entities/hive';
import type { Task } from '../../../domain/entities/task';
import { getCalendarService } from '../../../services/calendar';

// Görev detayı (TODO.md T4.7): Screen → hook → CalendarService. Görev canlı okunur; tamamlama,
// erteleme ve kapatma servistedir, hook yalnızca beklenmedik hatayı (`failed`) tutar.

export function useTaskDetail(id: string) {
  const service = getCalendarService();
  const taskQuery = useMemo(() => service.watchTask(id), [service, id]);
  const tasks = useLiveQuery(taskQuery, [id]);
  const row = tasks.data[0] as Task | undefined;
  const apiaryId = row?.apiaryId ?? '';
  const apiaryQuery = useMemo(() => service.watchApiary(apiaryId), [service, apiaryId]);
  const apiaries = useLiveQuery(apiaryQuery, [apiaryId]);
  const hiveId = row?.hiveId ?? '';
  const hiveQuery = useMemo(() => service.watchHive(hiveId), [service, hiveId]);
  const hives = useLiveQuery(hiveQuery, [hiveId]);

  const [failed, setFailed] = useState(false);
  const run = (action: () => unknown) => {
    try {
      action();
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  const task = service.describe({
    tasks: tasks.data as Task[],
    apiaries: apiaries.data as Apiary[],
    hives: hives.data as Hive[],
  });

  return {
    loaded: tasks.updatedAt !== undefined,
    task,
    /** Geri bildirimle giden bölge bilgisi. */
    climateProfileCode: (apiaries.data[0] as Apiary | undefined)?.climateProfileCode ?? null,
    snoozeOptions: task ? service.snoozeOptions(task) : [],
    failed,
    complete: () => run(() => service.complete(id)),
    reopen: () => run(() => service.reopen(id)),
    snooze: (days: number) => run(() => service.snooze(id, days)),
    dismiss: () => run(() => service.dismiss(id)),
  };
}

export type TaskDetailView = ReturnType<typeof useTaskDetail>;
