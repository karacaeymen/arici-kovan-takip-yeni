import { createQueenSummary } from '@/test-utils/queen-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { QueenCurrentCard, type QueenCurrentCardProps } from './QueenCurrentCard';

const props = (overrides: Partial<QueenCurrentCardProps> = {}): QueenCurrentCardProps => ({
  current: createQueenSummary({ queen: { notes: 'sakin' } }),
  endSheetVisible: false,
  failed: false,
  onAdd: jest.fn(),
  onOpenEnd: jest.fn(),
  onCloseEnd: jest.fn(),
  onEnd: jest.fn(),
  ...overrides,
});

describe('QueenCurrentCard', () => {
  it('kraliçenin yılını, rengini, yaşını, kaynağını, işaretini ve veriliş gününü gösterir', async () => {
    const p = props();
    await renderWithProviders(<QueenCurrentCard {...p} />);

    expect(screen.getByText('2025 doğumlu · Mavi')).toBeOnTheScreen();
    expect(screen.getByText('1 yaşında')).toBeOnTheScreen();
    expect(screen.getByText('Satın alındı')).toBeOnTheScreen();
    expect(screen.getByText('İşaretli')).toBeOnTheScreen();
    expect(screen.getByText('Verildiği gün: 12.05.2026')).toBeOnTheScreen();
    expect(screen.getByText('sakin')).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Mavi işaretli, 2025 doğumlu' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Kraliçe değiştir' }));
    expect(p.onAdd).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Kraliçe yok' }));
    expect(p.onOpenEnd).toHaveBeenCalled();
  });

  it('bu yıl doğan, işaretsiz, yılı bilinmeyen kraliçe metinleri', async () => {
    await renderWithProviders(
      <QueenCurrentCard
        {...props({
          current: createQueenSummary({
            ageYears: 0,
            color: null,
            queen: { isMarked: false, origin: 'own_rearing', birthYear: 2026 },
            yearColor: 'white',
          }),
        })}
      />,
    );
    expect(screen.getByText('Bu yıl doğdu')).toBeOnTheScreen();
    expect(screen.getByText('Kendi üretimim')).toBeOnTheScreen();
    expect(screen.getByText('İşaretsiz')).toBeOnTheScreen();
  });

  it('alt sayfada kraliçeye ne olduğu seçilir ("Değiştirildi" seçeneği yoktur)', async () => {
    const p = props({ endSheetVisible: true, failed: true });
    await renderWithProviders(<QueenCurrentCard {...p} />);

    expect(screen.getByText('Kraliçeye ne oldu?')).toBeOnTheScreen();
    expect(screen.getByRole('alert')).toHaveTextContent('Kaydedilemedi. Tekrar dene.');
    expect(screen.queryByRole('button', { name: 'Değiştirildi' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Oğul verdi' }));
    expect(p.onEnd).toHaveBeenCalledWith('swarmed');
  });

  it('kraliçe yoksa boş durum ve "Kraliçe ekle" gösterir', async () => {
    const p = props({ current: null });
    await renderWithProviders(<QueenCurrentCard {...p} />);

    expect(screen.getByText('Kayıtlı kraliçe yok')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Kraliçe yok' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Kraliçe ekle' }));
    expect(p.onAdd).toHaveBeenCalled();
  });
});
