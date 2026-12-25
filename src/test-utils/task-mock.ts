import type { AgendaTask } from '../domain/calendar/agenda';
import type { Task } from '../domain/entities/task';

import { IDS, SYNC_META } from './domain-fixtures';

// Takvim testleri (T4.7) için örnek görevler.

export const TASK_HIVE_TITLE = 'Kovan 7: denetim zamanı';

/** Yayla arılığı, 7 numaralı kovan için bekleyen denetim önerisi. */
export function createTask(overrides: Partial<Task> = {}): Task {
  return {
    id: IDS.record,
    businessId: IDS.business,
    ...SYNC_META,
    apiaryId: IDS.apiary,
    hiveId: IDS.hive,
    source: 'rule',
    ruleId: 'inspection-due',
    dedupKey: `inspection-due:${overrides.id ?? IDS.record}`,
    title: 'calendar.rules.inspectionDue.title',
    dueOn: '2026-12-25',
    status: 'pending',
    completedAt: null,
    snoozedUntil: null,
    notes: null,
    kind: 'inspection',
    priority: 'normal',
    windowEndsOn: null,
    message: {
      title: { key: 'calendar.rules.inspectionDue.title', params: { hiveNumber: 7 } },
      reason: {
        key: 'calendar.rules.inspectionDue.lastInspected',
        params: { days: 14, lastInspectedOn: '2026-12-11' },
      },
    },
    ...overrides,
  };
}

export function createAgendaTask(overrides: Partial<AgendaTask> = {}): AgendaTask {
  return {
    ...createTask(overrides),
    day: overrides.dueOn ?? '2026-12-25',
    overdue: false,
    apiaryName: 'Yayla',
    hiveNumber: 7,
    ...overrides,
  };
}
