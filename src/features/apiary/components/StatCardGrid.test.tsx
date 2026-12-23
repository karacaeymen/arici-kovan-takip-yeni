import { renderWithProviders, screen } from '@/test-utils/render';

import { type StatCardValues, StatCardGrid } from './StatCardGrid';

const STATS: StatCardValues = {
  totalHives: 12,
  activeHives: 10,
  inspectedRecently: 7,
  notInspectedRecently: 3,
  inWithdrawal: 2,
  seasonHoneyKg: 84.5,
  averageVarroaPercent: 1.8,
};

describe('StatCardGrid', () => {
  it('her sayıyı etiketiyle gösterir', async () => {
    await renderWithProviders(<StatCardGrid stats={STATS} />);

    expect(screen.getByRole('header', { name: 'Durum' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Aktif kovan: 10 / 12')).toBeOnTheScreen();
    expect(screen.getByLabelText('Son 14 günde bakılan: 7')).toBeOnTheScreen();
    expect(screen.getByLabelText('14 gündür bakılmayan: 3')).toBeOnTheScreen();
    expect(screen.getByLabelText('Arınma süresinde: 2')).toBeOnTheScreen();
    expect(screen.getByLabelText('Bu sezon bal: 84,5 kg')).toBeOnTheScreen();
    expect(screen.getByLabelText('Ortalama varroa: %1,8')).toBeOnTheScreen();
  });

  it('varroa ölçümü yoksa bunu söyler', async () => {
    await renderWithProviders(<StatCardGrid stats={{ ...STATS, averageVarroaPercent: null }} />);
    expect(screen.getByLabelText('Ortalama varroa: Ölçüm yok')).toBeOnTheScreen();
  });
});
