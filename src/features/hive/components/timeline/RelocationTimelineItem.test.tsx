import { renderWithProviders, screen } from '@/test-utils/render';

import { RelocationTimelineItem } from './RelocationTimelineItem';

describe('RelocationTimelineItem', () => {
  it('hangi arılıktan hangisine taşındığını gösterir; silinmiş arılığı belirtir', async () => {
    await renderWithProviders(
      <RelocationTimelineItem
        date="2026-06-03"
        record={{ notes: 'Kekik için' }}
        fromName={null}
        toName="Yayla"
      />,
    );
    expect(screen.getByText('Taşındı')).toBeOnTheScreen();
    expect(screen.getByText('Silinmiş arılık → Yayla')).toBeOnTheScreen();
    expect(screen.getByText('Kekik için')).toBeOnTheScreen();
  });
});
