import { renderWithProviders, screen } from '@/test-utils/render';

import { FeedingTimelineItem } from './FeedingTimelineItem';

describe('FeedingTimelineItem', () => {
  it('yemi ve miktarı Türkçe ondalıkla gösterir', async () => {
    await renderWithProviders(
      <FeedingTimelineItem
        date="2026-06-07"
        record={{ feedType: 'sugar_syrup', amount: 1.5, unit: 'l', notes: '1:1 şurup' }}
      />,
    );
    expect(screen.getByText('Besleme')).toBeOnTheScreen();
    expect(screen.getByText('07.06.2026')).toBeOnTheScreen();
    expect(screen.getByText('Şeker şurubu · 1,5 L')).toBeOnTheScreen();
    expect(screen.getByText('1:1 şurup')).toBeOnTheScreen();
  });
});
