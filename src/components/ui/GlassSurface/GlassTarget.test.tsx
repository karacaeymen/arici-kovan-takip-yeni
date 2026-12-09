import { Platform, Text } from 'react-native';

import { colors } from '@/theme';
import { renderWithProviders, screen } from '@/test-utils/render';

import { GlassSurface } from './GlassSurface';
import { GlassTarget, GlassTargetProvider } from './GlassTarget';

function Scene({ focused }: { focused: boolean }) {
  return (
    <GlassTargetProvider>
      <GlassTarget focused={focused}>
        <Text>İçerik</Text>
      </GlassTarget>
      <GlassSurface tone="bar" testID="cam">
        <Text>Çubuk</Text>
      </GlassSurface>
    </GlassTargetProvider>
  );
}

describe('GlassTarget', () => {
  afterEach(() => jest.restoreAllMocks());

  it('Android’de odaktaki ekran hedef olunca cam düz renk yerine bulanıklaşır', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await renderWithProviders(<Scene focused />);
    expect(screen.getByText('İçerik')).toBeOnTheScreen();
    expect(screen.getByTestId('cam')).not.toHaveStyle({ backgroundColor: colors.glassSolid });
  });

  it('Android’de odakta ekran yoksa düz renge düşer', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await renderWithProviders(<Scene focused={false} />);
    expect(screen.getByTestId('cam')).toHaveStyle({ backgroundColor: colors.glassSolid });
  });

  it('iOS’ta içeriği sarmadan gösterir', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await renderWithProviders(<Scene focused />);
    expect(screen.getByText('İçerik')).toBeOnTheScreen();
  });
});
