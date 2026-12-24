import { IDS, SYNC_META } from '../../test-utils/domain-fixtures';
import { type Task, taskSchema } from '../entities/task';

import type { Recommendation } from './Recommendation';
import { planRuleTasks, ruleTaskChanges, ruleTaskContent } from './task-dedup';

const recommendation = (key: string, overrides: Partial<Recommendation> = {}): Recommendation => ({
  ruleId: 'spring-check',
  kind: 'inspection',
  apiaryId: IDS.apiary,
  dedupKey: key,
  hiveId: null,
  period: '2027',
  dueOn: '2027-03-01',
  windowEndsOn: '2027-03-31',
  priority: 'normal',
  title: { key: 'calendar.rules.springCheck.title', params: {} },
  reason: { key: 'calendar.rules.springCheck.fromProfile', params: { profile: 'Ege' } },
  ...overrides,
});

const task = (id: string, key: string | null, overrides: Partial<Task> = {}): Task => ({
  id,
  businessId: IDS.business,
  ...SYNC_META,
  ...ruleTaskContent(recommendation(key ?? 'x')),
  source: key === null ? 'manual' : 'rule',
  ...(key === null
    ? {
        ruleId: null,
        dedupKey: null,
        kind: null,
        priority: null,
        windowEndsOn: null,
        message: null,
      }
    : {}),
  status: 'pending',
  completedAt: null,
  snoozedUntil: null,
  notes: null,
  ...overrides,
});

const KEY = `spring-check:apiary:${IDS.apiary}:2027`;

describe('ruleTaskContent', () => {
  it('önerinin görevde saklanan hâli; başlık alanına çeviri anahtarı yazılır', () => {
    const content = ruleTaskContent(recommendation(KEY));
    expect(content).toEqual({
      apiaryId: IDS.apiary,
      hiveId: null,
      ruleId: 'spring-check',
      dedupKey: KEY,
      title: 'calendar.rules.springCheck.title',
      dueOn: '2027-03-01',
      kind: 'inspection',
      priority: 'normal',
      windowEndsOn: '2027-03-31',
      message: {
        title: { key: 'calendar.rules.springCheck.title', params: {} },
        reason: { key: 'calendar.rules.springCheck.fromProfile', params: { profile: 'Ege' } },
      },
    });
    expect(taskSchema.safeParse(task(IDS.record, KEY)).success).toBe(true);
  });
});

describe('ruleTaskChanges', () => {
  it('yalnızca değişen alanları verir; metin anahtar sırasından bağımsız karşılaştırılır', () => {
    const current = task('t1', KEY, {
      message: {
        reason: { params: { profile: 'Ege' }, key: 'calendar.rules.springCheck.fromProfile' },
        title: { params: {}, key: 'calendar.rules.springCheck.title' },
      },
    });
    expect(ruleTaskChanges(current, ruleTaskContent(recommendation(KEY)))).toEqual({});
    expect(
      ruleTaskChanges(current, ruleTaskContent(recommendation(KEY, { dueOn: '2027-03-05' }))),
    ).toEqual({ dueOn: '2027-03-05' });
    const reason = { key: 'calendar.rules.springCheck.nationwide', params: {} };
    expect(ruleTaskChanges(current, ruleTaskContent(recommendation(KEY, { reason })))).toEqual({
      message: { title: { key: 'calendar.rules.springCheck.title', params: {} }, reason },
    });
  });
});

describe('planRuleTasks', () => {
  it('görevi olmayan öneriden görev üretir; aynı anahtarlı ikinci öneriyi atlar', () => {
    const plan = planRuleTasks([recommendation(KEY), recommendation(KEY)], []);
    expect(plan.create).toEqual([ruleTaskContent(recommendation(KEY))]);
    expect(plan).toMatchObject({ update: [], remove: [] });
  });

  it('değişmeyen bekleyen görevi plana almaz, değişeni günceller', () => {
    expect(planRuleTasks([recommendation(KEY)], [task('t1', KEY)])).toEqual({
      create: [],
      update: [],
      remove: [],
    });
    const plan = planRuleTasks([recommendation(KEY, { priority: 'high' })], [task('t1', KEY)]);
    expect(plan.update).toEqual([{ id: 't1', changes: { priority: 'high' } }]);
  });

  it.each([
    ['tamamlanan', { status: 'done', completedAt: '2027-03-02T09:00:00Z' }],
    ['ertelenen', { status: 'snoozed', snoozedUntil: '2027-03-10' }],
    ['kapatılan', { status: 'dismissed' }],
  ] as const)('%s görev değişmez, yeniden üretilmez ve kaldırılmaz', (_, overrides) => {
    const touched = task('t1', KEY, overrides);
    expect(planRuleTasks([recommendation(KEY, { dueOn: '2027-03-09' })], [touched])).toEqual({
      create: [],
      update: [],
      remove: [],
    });
    expect(planRuleTasks([], [touched])).toEqual({ create: [], update: [], remove: [] });
  });

  it('önerisi kalmayan bekleyen görevi kaldırır; elle eklenen görevlere dokunmaz', () => {
    const plan = planRuleTasks([], [task('t1', KEY), task('m1', null)]);
    expect(plan).toEqual({ create: [], update: [], remove: ['t1'] });
  });

  it('silinmiş görevi yok sayar: öneri yeniden görev olur', () => {
    const deleted = task('t1', KEY, { deletedAt: '2027-03-02T09:00:00Z' });
    const plan = planRuleTasks([recommendation(KEY)], [deleted]);
    expect(plan.create).toHaveLength(1);
    expect(plan.remove).toEqual([]);
  });

  it('aynı anahtarlı görevleri tekilleştirir: en eski bekleyen kalır', () => {
    const older = task('t2', KEY, { createdAt: '2026-10-01T08:00:00Z' });
    const newer = task('t1', KEY, { createdAt: '2026-10-01T09:00:00Z', dueOn: '2027-02-01' });
    const plan = planRuleTasks([recommendation(KEY)], [newer, older]);
    expect(plan).toEqual({ create: [], update: [], remove: ['t1'] });
  });

  it('kullanıcının dokunduğu kopya varsa o kalır, bekleyen kopyalar kaldırılır', () => {
    const done = task('t9', KEY, {
      createdAt: '2026-10-01T09:00:00Z',
      status: 'done',
      completedAt: '2027-03-02T09:00:00Z',
    });
    const pending = task('t1', KEY, { createdAt: '2026-10-01T08:00:00Z' });
    expect(planRuleTasks([recommendation(KEY)], [pending, done])).toEqual({
      create: [],
      update: [],
      remove: ['t1'],
    });
    expect(planRuleTasks([], [pending, done]).remove).toEqual(['t1']);
  });

  it('eşit oluşturulma zamanında kimliğe göre seçer; sonuç sırası kararlı', () => {
    const plan = planRuleTasks(
      [recommendation(KEY)],
      [task('t3', KEY), task('t1', KEY), task('t2', KEY)],
    );
    expect(plan.remove).toEqual(['t2', 't3']);
  });
});
