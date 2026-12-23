import { renderWithProviders, screen } from '@/test-utils/render';

import { RelocationSummary } from './RelocationSummary';

describe('RelocationSummary', () => {
  it('çok kovan seçildiyse numaraları kısaltır', async () => {
    const numbers = Array.from({ length: 11 }, (_, i) => i + 1);
    await renderWithProviders(<RelocationSummary numbers={numbers} fromNames={['A', 'B']} />);

    expect(screen.getByText('11 kovan taşınacak')).toBeOnTheScreen();
    expect(screen.getByText('No. 1, 2, 3, 4, 5, 6, 7, 8 ve 3 kovan daha')).toBeOnTheScreen();
    expect(screen.getByText('Şu an: A, B')).toBeOnTheScreen();
  });
});
