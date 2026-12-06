import { createQueenSummary } from '@/test-utils/queen-mock';
import { renderWithProviders, screen } from '@/test-utils/render';

import { QueenHistoryItem } from './QueenHistoryItem';

describe('QueenHistoryItem', () => {
  it('doğum yılını, rengi, kovanda kaldığı dönemi ve ayrılış nedenini gösterir', async () => {
    const data = createQueenSummary({
      color: 'red',
      yearColor: 'red',
      yearLabel: '23',
      queen: {
        birthYear: 2023,
        introducedOn: '2024-04-01',
        endedOn: '2026-05-12',
        endReason: 'swarmed',
        notes: 'saldırgandı',
      },
    });
    await renderWithProviders(<QueenHistoryItem data={data} />);

    expect(screen.getByText('2023 doğumlu · Kırmızı')).toBeOnTheScreen();
    expect(screen.getByText('01.04.2024 – 12.05.2026 · Oğul verdi')).toBeOnTheScreen();
    expect(screen.getByText('saldırgandı')).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Kırmızı işaretli, 2023 doğumlu' })).toBeOnTheScreen();
  });

  it('yılı bilinmeyen, kapanmamış kaydı veriliş günüyle gösterir', async () => {
    const data = createQueenSummary({
      color: null,
      yearColor: null,
      yearLabel: null,
      ageYears: null,
      queen: { birthYear: null },
    });
    await renderWithProviders(<QueenHistoryItem data={data} />);

    expect(screen.getByText('Doğum yılı bilinmiyor')).toBeOnTheScreen();
    expect(screen.getByText('Verildiği gün: 12.05.2026')).toBeOnTheScreen();
  });
});
