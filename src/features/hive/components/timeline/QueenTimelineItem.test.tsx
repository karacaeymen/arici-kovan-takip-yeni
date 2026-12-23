import { renderWithProviders, screen } from '@/test-utils/render';

import { QueenTimelineItem } from './QueenTimelineItem';

const record = {
  birthYear: 2025,
  origin: 'purchased' as const,
  endReason: null,
  notes: null,
};

describe('QueenTimelineItem', () => {
  it('verilişte disk, doğum yılı ve kaynağı gösterir', async () => {
    await renderWithProviders(
      <QueenTimelineItem
        event="introduced"
        date="2026-05-12"
        record={record}
        color="blue"
        yearLabel="25"
      />,
    );
    expect(screen.getByText('Kraliçe verildi')).toBeOnTheScreen();
    expect(screen.getByText('25', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('Kraliçe: 2025 doğumlu')).toBeOnTheScreen();
    expect(screen.getByText('Kaynak: Satın alındı')).toBeOnTheScreen();
  });

  it('ayrılışta nedeni gösterir', async () => {
    await renderWithProviders(
      <QueenTimelineItem
        event="ended"
        date="2026-06-01"
        record={{ ...record, birthYear: null, endReason: 'swarmed' }}
      />,
    );
    expect(screen.getByText('Kraliçe ayrıldı')).toBeOnTheScreen();
    expect(screen.getByText('Neden: Oğul verdi')).toBeOnTheScreen();
  });
});
