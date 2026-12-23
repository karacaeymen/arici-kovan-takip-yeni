import { StyleSheet } from 'react-native';

import { colors } from '@/theme';
import { renderWithProviders, screen } from '@/test-utils/render';

import { QueenBadge } from './QueenBadge';

const discStyle = (name: string) =>
  StyleSheet.flatten(screen.getByRole('image', { name }).props.style) as Record<string, unknown>;

describe('QueenBadge', () => {
  it.each([
    ['white', colors.queenWhite, 'Beyaz'],
    ['yellow', colors.queenYellow, 'Sarı'],
    ['red', colors.queenRed, 'Kırmızı'],
    ['green', colors.queenGreen, 'Yeşil'],
    ['blue', colors.queenBlue, 'Mavi'],
  ] as const)(
    '%s işaretli disk renkli, kısa yıllı ve ekran okuyucuda adlı',
    async (color, fill, name) => {
      await renderWithProviders(<QueenBadge color={color} yearLabel="25" birthYear={2025} />);

      expect(screen.getByText('25')).toBeOnTheScreen();
      expect(discStyle(`${name} işaretli, 2025 doğumlu`)).toMatchObject({
        backgroundColor: fill,
        borderColor: colors.text,
        borderWidth: 2,
      });
    },
  );

  it('işaretsiz kraliçede kesik çizgili boş disk, yıl yine yazılır', async () => {
    await renderWithProviders(<QueenBadge color={null} yearLabel="24" birthYear={2024} />);

    expect(screen.getByText('24')).toBeOnTheScreen();
    expect(discStyle('İşaretsiz, 2024 doğumlu')).toMatchObject({ borderStyle: 'dashed' });
  });

  it('yılı bilinmeyen kraliçede "?" yazar', async () => {
    await renderWithProviders(<QueenBadge color={null} yearLabel={null} birthYear={null} />);

    expect(screen.getByText('?')).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Doğum yılı bilinmiyor' })).toBeOnTheScreen();
  });

  it('büyük boyu tasarımdaki 76 px disktir (v5)', async () => {
    await renderWithProviders(
      <QueenBadge size="lg" color="blue" yearLabel="25" birthYear={2025} />,
    );
    expect(discStyle('Mavi işaretli, 2025 doğumlu')).toMatchObject({ width: 76, height: 76 });
  });
});
