import type { Task, TaskMessage } from '../entities/task';
import { compareTimestamps } from '../shared/timestamps';

import type { Recommendation } from './Recommendation';

// Kural önerilerini yerel görevlerle uzlaştırma (TODO.md T4.6). Saf fonksiyon: servis önerileri
// ve aynı arılığın kural görevlerini verir, dönen planı repository'ye uygular.
//
// Kurallar:
// - Görev, önerinin `dedupKey`'iyle eşleşir. Anahtarı olan görev yoksa öneri yeni görev olur.
// - Kullanıcının dokunduğu görev (tamamlanan, ertelenen, kapatılan) **hiç değişmez** ve anahtarı
//   yeniden görev üretmez; öneri sürse de yeni görev açılmaz.
// - Bekleyen görev önerinin güncel hâline getirilir (gün, pencere, öncelik, metin…). Değişen bir
//   şey yoksa plana girmez; böylece her çalıştırmada senkron trafiği oluşmaz.
// - Önerisi artık üretilmeyen bekleyen görev kaldırılır (koşul ortadan kalktı ya da pencere
//   bitti). Kullanıcının dokunduğu görev kalır.
// - Aynı anahtarlı birden fazla görev (iki cihazda çevrimdışı üretilmiş) tekilleştirilir:
//   kullanıcının dokunduğu varsa o, yoksa en eski görev kalır; diğer bekleyenler kaldırılır.
// Silinmiş görevler (`deletedAt`) yok sayılır.

/** Görevde saklanan öneri alanları. `title` başlığın çeviri anahtarıdır (metin yoksa yedek). */
export type RuleTaskContent = Pick<
  Task,
  | 'apiaryId'
  | 'hiveId'
  | 'ruleId'
  | 'dedupKey'
  | 'title'
  | 'dueOn'
  | 'kind'
  | 'priority'
  | 'windowEndsOn'
  | 'message'
>;

export interface RuleTaskUpdate {
  id: string;
  changes: Partial<RuleTaskContent>;
}

export interface RuleTaskPlan {
  create: RuleTaskContent[];
  update: RuleTaskUpdate[];
  /** Kaldırılacak bekleyen görevlerin kimlikleri. */
  remove: string[];
}

/** Önerinin görevde saklanan hâli. */
export function ruleTaskContent(recommendation: Recommendation): RuleTaskContent {
  return {
    apiaryId: recommendation.apiaryId,
    hiveId: recommendation.hiveId,
    ruleId: recommendation.ruleId,
    dedupKey: recommendation.dedupKey,
    title: recommendation.title.key,
    dueOn: recommendation.dueOn,
    kind: recommendation.kind,
    priority: recommendation.priority,
    windowEndsOn: recommendation.windowEndsOn,
    message: { title: recommendation.title, reason: recommendation.reason },
  };
}

/** Anahtar sırasından bağımsız JSON (sunucu `jsonb` anahtarları yeniden sıralayabilir). */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

const sameMessage = (a: TaskMessage | null, b: TaskMessage | null) => canonical(a) === canonical(b);

/** Bekleyen görevin öneriye göre değişen alanları; değişen yoksa boş nesne. */
export function ruleTaskChanges(task: Task, content: RuleTaskContent): Partial<RuleTaskContent> {
  const changes: Partial<RuleTaskContent> = {};
  const keys = [
    'apiaryId',
    'hiveId',
    'ruleId',
    'title',
    'dueOn',
    'kind',
    'priority',
    'windowEndsOn',
  ] as const;
  for (const key of keys) {
    if (task[key] !== content[key]) Object.assign(changes, { [key]: content[key] });
  }
  if (!sameMessage(task.message, content.message)) changes.message = content.message;
  return changes;
}

/** Kullanıcı görevle bir şey yaptı mı (tamamladı, erteledi, kapattı). */
export const isTouchedByUser = (task: Pick<Task, 'status'>) => task.status !== 'pending';

/** Aynı anahtarlı görevlerden kalacak olan: kullanıcının dokunduğu, yoksa en eski. */
function keeperOf(tasks: readonly Task[]): Task {
  return [...tasks].sort(
    (a, b) =>
      Number(isTouchedByUser(b)) - Number(isTouchedByUser(a)) ||
      compareTimestamps(a.createdAt, b.createdAt) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  )[0]!;
}

/**
 * Önerileri görevlerle uzlaştırır. `tasks`, önerilerin arılığına ait kural görevleridir
 * (`source: 'rule'`); elle eklenen görevler ve başka kaynaklar plana girmez.
 */
export function planRuleTasks(
  recommendations: readonly Recommendation[],
  tasks: readonly Task[],
): RuleTaskPlan {
  const byKey = new Map<string, Task[]>();
  for (const task of tasks) {
    if (task.source !== 'rule' || task.deletedAt !== null || task.dedupKey === null) continue;
    const group = byKey.get(task.dedupKey);
    if (group) group.push(task);
    else byKey.set(task.dedupKey, [task]);
  }

  const plan: RuleTaskPlan = { create: [], update: [], remove: [] };
  const recommended = new Set<string>();
  for (const recommendation of recommendations) {
    if (recommended.has(recommendation.dedupKey)) continue;
    recommended.add(recommendation.dedupKey);
    const content = ruleTaskContent(recommendation);
    const group = byKey.get(recommendation.dedupKey);
    if (!group) {
      plan.create.push(content);
      continue;
    }
    const keeper = keeperOf(group);
    if (!isTouchedByUser(keeper)) {
      const changes = ruleTaskChanges(keeper, content);
      if (Object.keys(changes).length > 0) plan.update.push({ id: keeper.id, changes });
    }
  }

  for (const [key, group] of byKey) {
    const keeper = recommended.has(key) ? keeperOf(group) : null;
    for (const task of group) {
      if (task === keeper || isTouchedByUser(task)) continue;
      plan.remove.push(task.id);
    }
  }
  plan.remove.sort();
  return plan;
}
