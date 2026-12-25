import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { TreatmentTimelineItem } from './TreatmentTimelineItem';

const record = {
  productCode: 'Oksalik asit',
  startedOn: '2026-06-01',
  endedOn: '2026-06-03',
  dose: '2 şerit',
  notes: null,
};

describe('TreatmentTimelineItem', () => {
  it('ilacı, aralığı, dozu ve arınmanın son gününü gösterir', async () => {
    await renderWithProviders(
      <TreatmentTimelineItem date="2026-06-01" record={record} withdrawalEndsOn="2026-06-17" />,
    );
    expect(screen.getByText('İlaçlama: Oksalik asit')).toBeOnTheScreen();
    expect(screen.getByText('01.06.2026 – 03.06.2026')).toBeOnTheScreen();
    expect(screen.getByText('Doz: 2 şerit')).toBeOnTheScreen();
    expect(screen.getByText('Arınma 17.06.2026 gününe kadar')).toBeOnTheScreen();
  });

  it('bitmiş ilaçlamada bitiş düğmesi göstermez', async () => {
    await renderWithProviders(
      <TreatmentTimelineItem
        date="2026-06-01"
        record={record}
        withdrawalEndsOn="2026-06-17"
        onEnterEnd={jest.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Bitiş tarihini gir' })).toBeNull();
  });

  it('süren ve arınmasız ilaçlamayı yazar', async () => {
    await renderWithProviders(
      <TreatmentTimelineItem
        date="2026-06-01"
        record={{ ...record, endedOn: null, dose: null }}
        withdrawalEndsOn={null}
      />,
    );
    expect(screen.getByText('01.06.2026 – Sürüyor')).toBeOnTheScreen();
    expect(screen.getByText('Arınma yok')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Bitiş tarihini gir' })).toBeNull();
  });

  it('süren ilaçlamada "Bitiş tarihini gir" düğmesi bitiş ekranını ister', async () => {
    const onEnterEnd = jest.fn();
    await renderWithProviders(
      <TreatmentTimelineItem
        date="2026-06-01"
        record={{ ...record, endedOn: null }}
        withdrawalEndsOn="2026-06-15"
        onEnterEnd={onEnterEnd}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Bitiş tarihini gir' }));
    expect(onEnterEnd).toHaveBeenCalled();
  });
});
