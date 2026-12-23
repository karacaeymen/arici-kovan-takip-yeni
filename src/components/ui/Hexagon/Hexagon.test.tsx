import { Text } from 'react-native';

import { renderWithProviders, screen } from '@/test-utils/render';

import { Hexagon } from './Hexagon';

describe('Hexagon', () => {
  it('içeriği ortada gösterir ve yüksekliği sivri altıgen oranından hesaplar', async () => {
    await renderWithProviders(
      <Hexagon size={100} fill="honey" testID="altigen">
        <Text>24</Text>
      </Hexagon>,
    );
    expect(screen.getByText('24')).toBeOnTheScreen();
    expect(screen.getByTestId('altigen')).toHaveStyle({ width: 100, height: 115 });
  });

  it('verilen yüksekliği kullanır', async () => {
    await renderWithProviders(<Hexagon size={38} height={42} testID="sekme" />);
    expect(screen.getByTestId('sekme')).toHaveStyle({ width: 38, height: 42 });
  });
});
