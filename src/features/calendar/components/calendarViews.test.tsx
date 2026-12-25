import { type AgendaPage, agendaPage, buildAgenda } from '@/domain/calendar/agenda';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { createTask, TASK_HIVE_TITLE } from '@/test-utils/task-mock';

import { CalendarDayView } from './CalendarDayView';
import { CalendarMonthView } from './CalendarMonthView';
import { CalendarPeriodNav } from './CalendarPeriodNav';
import { periodTitle } from './calendarTexts';
import { CalendarViewSwitcher } from './CalendarViewSwitcher';
import { CalendarWeekView } from './CalendarWeekView';
import { CalendarYearView } from './CalendarYearView';

// Görünümler gerçek takvim hesabının (`agendaPage`) ürettiği sayfalarla denenir.

const TODAY = '2026-12-25';
const agendaOf = (count: number) =>
  buildAgenda(
    {
      tasks: Array.from({ length: count }, (_, index) => createTask({ id: `gorev-${index}` })),
      apiaries: [],
      hives: [],
    },
    TODAY,
  );

function page<V extends AgendaPage['view']>(view: V, count = 2, date = TODAY) {
  return agendaPage(agendaOf(count), view, date) as Extract<AgendaPage, { view: V }>;
}

describe('CalendarDayView', () => {
  it('günün görevlerini gösterir, basınca açar', async () => {
    const onOpenTask = jest.fn();
    await renderWithProviders(<CalendarDayView {...page('day')} onOpenTask={onOpenTask} />);
    expect(screen.getByRole('header', { name: '25 Aralık Cuma' })).toBeOnTheScreen();
    await fireEvent.press(screen.getAllByText(TASK_HIVE_TITLE)[0]!);
    expect(onOpenTask).toHaveBeenCalledWith('gorev-0');
  });

  it('görev yoksa boş durum metni', async () => {
    await renderWithProviders(<CalendarDayView {...page('day', 0)} onOpenTask={jest.fn()} />);
    expect(screen.getByText('Bu gün için görev yok')).toBeOnTheScreen();
  });
});

describe('CalendarWeekView', () => {
  it('yedi günü sayılarıyla gösterir; güne basınca günü açar; kalabalık gün kısaltılır', async () => {
    const onOpenDay = jest.fn();
    await renderWithProviders(
      <CalendarWeekView {...page('week', 6)} onOpenDay={onOpenDay} onOpenTask={jest.fn()} />,
    );
    expect(
      screen.getByRole('button', { name: '21 Aralık Pazartesi, Görev yok' }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '25 Aralık Cuma, Bugün, 6 görev' }));
    expect(onOpenDay).toHaveBeenCalledWith(TODAY);

    expect(screen.getAllByText(TASK_HIVE_TITLE)).toHaveLength(4);
    await fireEvent.press(screen.getByRole('button', { name: 'Hepsini göster (6)' }));
    expect(screen.getAllByText(TASK_HIVE_TITLE)).toHaveLength(6);
  });
});

describe('CalendarMonthView', () => {
  it('gün hücresi tarih ve görev sayısıyla okunur; basınca günü açar', async () => {
    const onOpenDay = jest.fn();
    await renderWithProviders(<CalendarMonthView {...page('month')} onOpenDay={onOpenDay} />);
    expect(screen.getAllByRole('button')).toHaveLength(35);
    expect(screen.getByRole('button', { name: '30 Kasım Pazartesi, Görev yok' })).toHaveStyle({
      minHeight: 56,
    });
    await fireEvent.press(screen.getByRole('button', { name: '25 Aralık Cuma, Bugün, 2 görev' }));
    expect(onOpenDay).toHaveBeenCalledWith(TODAY);
  });
});

describe('CalendarYearView', () => {
  it('on iki ayı sayılarıyla gösterir; aya basınca ayı açar', async () => {
    const onOpenMonth = jest.fn();
    await renderWithProviders(<CalendarYearView {...page('year')} onOpenMonth={onOpenMonth} />);
    expect(screen.getAllByRole('button')).toHaveLength(12);
    await fireEvent.press(screen.getByRole('button', { name: 'Aralık, Bu ay, 2 görev' }));
    expect(onOpenMonth).toHaveBeenCalledWith('2026-12-01');
  });
});

describe('gezinme', () => {
  it('görünüm değiştirici seçili görünümü bildirir', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<CalendarViewSwitcher view="week" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Hafta' })).toBeSelected();
    await fireEvent.press(screen.getByRole('button', { name: 'Yıl' }));
    expect(onChange).toHaveBeenCalledWith('year');
  });

  it('önceki, sonraki ve bugün', async () => {
    const onStep = jest.fn();
    const onToday = jest.fn();
    await renderWithProviders(
      <CalendarPeriodNav
        page={page('month')}
        showsToday={false}
        onStep={onStep}
        onToday={onToday}
      />,
    );
    expect(screen.getByRole('header', { name: 'Aralık 2026' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Önceki ay' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Sonraki ay' }));
    expect(onStep.mock.calls).toEqual([[-1], [1]]);
    await fireEvent.press(screen.getByRole('button', { name: 'Bugün' }));
    expect(onToday).toHaveBeenCalled();
  });

  it('bugün görünüyorsa "Bugün" düğmesi yoktur', async () => {
    await renderWithProviders(
      <CalendarPeriodNav page={page('day')} showsToday onStep={jest.fn()} onToday={jest.fn()} />,
    );
    expect(screen.queryByRole('button', { name: 'Bugün' })).toBeNull();
  });

  it('dönem adları', () => {
    expect(periodTitle(page('day'))).toBe('25 Aralık 2026');
    expect(periodTitle(page('week'))).toBe('21 – 27 Aralık 2026');
    expect(periodTitle(page('week', 0, '2026-12-01'))).toBe('30 Kasım – 6 Aralık 2026');
    expect(periodTitle(page('week', 0, '2027-01-01'))).toBe('28 Aralık 2026 – 3 Ocak 2027');
    expect(periodTitle(page('year'))).toBe('2026');
  });
});
