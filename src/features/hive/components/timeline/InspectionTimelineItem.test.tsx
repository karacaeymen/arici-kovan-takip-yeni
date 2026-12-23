import { renderWithProviders, screen } from '@/test-utils/render';

import { InspectionTimelineItem } from './InspectionTimelineItem';

const record = {
  beeFrames: 8,
  broodFrames: 5,
  honeyFrames: null,
  queenStatus: 'eggs_seen' as const,
  temperament: 'calm' as const,
  varroaMiteCount: 4,
  notes: 'Oğul hücresi yok',
};

describe('InspectionTimelineItem', () => {
  it('günü, çerçeveleri, kraliçe durumunu, varroayı ve notu gösterir', async () => {
    await renderWithProviders(<InspectionTimelineItem date="2026-06-05" record={record} />);
    expect(screen.getByText('Denetim')).toBeOnTheScreen();
    expect(screen.getByText('05.06.2026')).toBeOnTheScreen();
    expect(screen.getByText('8 arılı çerçeve · 5 yavrulu')).toBeOnTheScreen();
    expect(screen.getByText('Yumurta var · Sakin')).toBeOnTheScreen();
    expect(screen.getByText('Varroa: 4 akar')).toBeOnTheScreen();
    expect(screen.getByText('Oğul hücresi yok')).toBeOnTheScreen();
  });

  it('boş alanlar için satır çizmez', async () => {
    await renderWithProviders(
      <InspectionTimelineItem
        date="2026-06-05"
        record={{
          ...record,
          beeFrames: null,
          broodFrames: null,
          queenStatus: null,
          temperament: null,
          varroaMiteCount: null,
          notes: null,
        }}
      />,
    );
    expect(screen.getByLabelText('Denetim, 05.06.2026')).toBeOnTheScreen();
  });
});
