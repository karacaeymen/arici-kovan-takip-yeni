import { renderWithProviders, screen } from '@/test-utils/render';

import { HarvestTimelineItem } from './HarvestTimelineItem';

const record = { frameCount: 6, weightKg: 12.5, withdrawalWarningAcknowledged: false, notes: null };

describe('HarvestTimelineItem', () => {
  it('çerçeve ve kiloyu gösterir', async () => {
    await renderWithProviders(<HarvestTimelineItem date="2026-08-20" record={record} />);
    expect(screen.getByText('Bal sağımı')).toBeOnTheScreen();
    expect(screen.getByText('6 çerçeve · 12,5 kg')).toBeOnTheScreen();
    expect(screen.queryByText('Arınma uyarısına rağmen kaydedildi')).toBeNull();
  });

  it('arınma uyarısına rağmen girilen kaydı belirtir', async () => {
    await renderWithProviders(
      <HarvestTimelineItem
        date="2026-08-20"
        record={{ ...record, frameCount: null, withdrawalWarningAcknowledged: true }}
      />,
    );
    expect(screen.getByText('12,5 kg')).toBeOnTheScreen();
    expect(screen.getByText('Arınma uyarısına rağmen kaydedildi')).toBeOnTheScreen();
  });
});
