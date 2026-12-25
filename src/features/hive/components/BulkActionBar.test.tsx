import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { BulkActionBar, type BulkActionBarProps } from './BulkActionBar';

const props = (overrides: Partial<BulkActionBarProps> = {}): BulkActionBarProps => ({
  selectedCount: 3,
  statuses: ['active', 'dead', 'sold', 'merged'],
  failed: false,
  sheetVisible: false,
  onSelectAll: jest.fn(),
  onCancel: jest.fn(),
  onOpenStatus: jest.fn(),
  onCloseStatus: jest.fn(),
  onChooseStatus: jest.fn(),
  onRelocate: jest.fn(),
  onPrintLabels: jest.fn(),
  onFeed: jest.fn(),
  onTreat: jest.fn(),
  ...overrides,
});

describe('BulkActionBar', () => {
  it('seçilen sayıyı gösterir; tümünü seç, durum ve vazgeç eylemlerini verir', async () => {
    const p = props();
    await renderWithProviders(<BulkActionBar {...p} />);

    expect(screen.getByText('3 kovan seçildi')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Tümünü seç' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Durumu değiştir' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Taşı' }));
    await fireEvent.press(screen.getByRole('button', { name: 'QR etiket' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Besle' }));
    await fireEvent.press(screen.getByRole('button', { name: 'İlaçla' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(p.onFeed).toHaveBeenCalled();
    expect(p.onTreat).toHaveBeenCalled();
    expect(p.onSelectAll).toHaveBeenCalled();
    expect(p.onRelocate).toHaveBeenCalled();
    expect(p.onPrintLabels).toHaveBeenCalled();
    expect(p.onOpenStatus).toHaveBeenCalled();
    expect(p.onCancel).toHaveBeenCalled();
  });

  it('hiç seçim yokken durum değiştirilemez; hata gösterilir', async () => {
    await renderWithProviders(<BulkActionBar {...props({ selectedCount: 0, failed: true })} />);
    expect(screen.getByRole('button', { name: 'Durumu değiştir' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Taşı' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'QR etiket' })).toBeDisabled();
    expect(screen.getByText('Durum değiştirilemedi. Tekrar dene.')).toBeOnTheScreen();
  });

  it('durum panelinden seçilen durumu verir', async () => {
    const p = props({ sheetVisible: true });
    await renderWithProviders(<BulkActionBar {...p} />);

    expect(screen.getByText('Seçilen kovanların durumu')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Satıldı' }));
    expect(p.onChooseStatus).toHaveBeenCalledWith('sold');
  });
});
