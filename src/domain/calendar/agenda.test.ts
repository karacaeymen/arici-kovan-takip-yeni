import { IDS } from '../../test-utils/domain-fixtures';
import { createTask } from '../../test-utils/task-mock';

import { agendaPage, buildAgenda, snoozeDateOf, toAgendaTasks } from './agenda';

const TODAY = '2026-12-25';
const places = {
  apiaries: [{ id: IDS.apiary, name: 'Yayla' }],
  hives: [
    { id: IDS.hive, number: 7 },
    { id: IDS.session, number: 2 },
  ],
};
const at = (day: number) => new Date(2026, 11, day, 23, 30).toISOString();

const tasks = [
  createTask({ id: 'bugun' }),
  createTask({ id: 'gecikmis', dueOn: '2026-12-20' }),
  createTask({ id: 'eski', dueOn: '2026-12-10', priority: 'low' }),
  createTask({
    id: 'ertelenmis',
    dueOn: '2026-12-20',
    status: 'snoozed',
    snoozedUntil: '2027-01-02',
  }),
  createTask({ id: 'yapilmis', dueOn: '2026-12-10', status: 'done', completedAt: at(25) }),
  createTask({ id: 'kapali', status: 'dismissed' }),
  createTask({ id: 'onemli', priority: 'high' }),
  createTask({ id: 'kovan-2', hiveId: IDS.session }),
];
const agenda = buildAgenda({ tasks, ...places }, TODAY);
const ids = (list: readonly { id: string }[] = []) => list.map(({ id }) => id);

describe('buildAgenda', () => {
  it('günü geçmiş açık görevleri eskiden yeniye verir; tamamlanan ve ertelenen gecikmiş değildir', () => {
    expect(ids(agenda.overdue)).toEqual(['eski', 'gecikmis']);
  });

  it('gün içinde önce öncelik, sonra kovan numarası; tamamlanan yapıldığı günde en sonda', () => {
    expect(ids(agenda.byDay.get(TODAY))).toEqual(['onemli', 'kovan-2', 'bugun', 'yapilmis']);
  });

  it('ertelenen görev yeni gününde, kapatılan hiçbir günde görünmez', () => {
    expect(ids(agenda.byDay.get('2027-01-02'))).toEqual(['ertelenmis']);
    expect(ids([...agenda.byDay.values()].flat())).not.toContain('kapali');
  });

  it('ertelendiği gün de geçmişse yeniden gecikmiş sayılır', () => {
    const task = createTask({ status: 'snoozed', dueOn: '2026-12-01', snoozedUntil: '2026-12-24' });
    expect(buildAgenda({ tasks: [task], ...places }, TODAY).overdue).toHaveLength(1);
  });

  it('yer adlarını ekler; arılığı ve kovanı olmayan ya da silinmiş görevde boş kalır', () => {
    const [known, business, removed] = toAgendaTasks(
      {
        tasks: [
          createTask(),
          createTask({ apiaryId: null, hiveId: null }),
          createTask({ apiaryId: IDS.apiary2, hiveId: IDS.user }),
        ],
        ...places,
      },
      TODAY,
    );
    expect(known).toMatchObject({ apiaryName: 'Yayla', hiveNumber: 7 });
    expect(business).toMatchObject({ apiaryName: null, hiveNumber: null });
    expect(removed).toMatchObject({ apiaryName: null, hiveNumber: null });
  });
});

describe('agendaPage', () => {
  it('gün: tamamlanan sayıya girmez', () => {
    const page = agendaPage(agenda, 'day', TODAY);
    expect(page).toMatchObject({ day: { weekday: 5, isToday: true, openCount: 3 } });
  });

  it('hafta: yedi gün', () => {
    const page = agendaPage(agenda, 'week', TODAY);
    expect(page.view === 'week' && page.days.map((day) => day.openCount)).toEqual([
      0, 0, 0, 0, 3, 0, 0,
    ]);
  });

  it('ay: komşu ayın günü işaretlidir ama görevi yine görünür', () => {
    const page = agendaPage(agenda, 'month', TODAY);
    if (page.view !== 'month') throw new Error('ay beklenir');
    expect(page.month).toBe('2026-12-01');
    const january = page.weeks.flat().find((day) => day.date === '2027-01-02');
    expect(january).toMatchObject({ inMonth: false, openCount: 1 });
  });

  it('yıl: ayların açık görev sayıları', () => {
    const page = agendaPage(agenda, 'year', TODAY);
    if (page.view !== 'year') throw new Error('yıl beklenir');
    expect(page.months).toHaveLength(12);
    expect(page.months[11]).toEqual({ month: '2026-12-01', isCurrent: true, openCount: 5 });
    expect(page.months[0]).toEqual({ month: '2026-01-01', isCurrent: false, openCount: 0 });
  });
});

describe('snoozeDateOf', () => {
  it('gösterildiği günden, günü geçmişse bugünden sayar', () => {
    const task = (dueOn: string, snoozedUntil: string | null = null) =>
      createTask({ dueOn, snoozedUntil, status: snoozedUntil ? 'snoozed' : 'pending' });
    expect(snoozeDateOf(task('2026-12-10'), 1, TODAY)).toBe('2026-12-26');
    expect(snoozeDateOf(task('2027-01-10'), 3, TODAY)).toBe('2027-01-13');
    expect(snoozeDateOf(task('2026-12-10', '2026-12-30'), 7, TODAY)).toBe('2027-01-06');
  });
});
