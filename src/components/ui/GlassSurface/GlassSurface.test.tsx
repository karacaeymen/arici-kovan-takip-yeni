import { Platform, Text } from 'react-native';

import { colors } from '@/theme';
import { renderWithProviders, screen } from '@/test-utils/render';

import { GlassSurface } from './GlassSurface';

describe('GlassSurface', () => {
  afterEach(() => jest.restoreAllMocks());

  it('iOS’ta içeriği bulanık yüzeyin üstünde gösterir', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await renderWithProviders(
      <GlassSurface tone="bar" testID="cam">
        <Text>Arılıklar</Text>
      </GlassSurface>,
    );
    expect(screen.getByText('Arılıklar')).toBeOnTheScreen();
  });

  it('Android’de bulanıklık hedefi yokken neredeyse opak düz renk kullanır', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await renderWithProviders(
      <GlassSurface tone="header" testID="cam">
        <Text>Ayarlar</Text>
      </GlassSurface>,
    );
    expect(screen.getByTestId('cam')).toHaveStyle({ backgroundColor: colors.glassSolid });
  });
});
