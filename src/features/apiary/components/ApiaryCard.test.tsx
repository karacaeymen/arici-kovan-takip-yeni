import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { ApiaryCard } from './ApiaryCard';
import { ApiaryInfo } from './ApiaryInfo';

describe('ApiaryCard', () => {
  it('adı ve konum durumunu gösterir, basılınca açar', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<ApiaryCard name="Yayla" hasLocation onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Yayla, Konum kayıtlı' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('konum yoksa hava uyarısı gelmeyeceğini söyler', async () => {
    await renderWithProviders(<ApiaryCard name="Ova" hasLocation={false} onPress={jest.fn()} />);
    expect(screen.getByText('Konum yok: hava uyarısı gelmez')).toBeOnTheScreen();
  });
});

describe('ApiaryInfo', () => {
  it('konumu, bölgeyi ve notu gösterir', async () => {
    await renderWithProviders(
      <ApiaryInfo latitude={39.9} longitude={32.8} climateLabel="İç Anadolu" notes="Kuzey" />,
    );
    expect(screen.getByText('39,9, 32,8')).toBeOnTheScreen();
    expect(screen.getByText('İç Anadolu')).toBeOnTheScreen();
    expect(screen.getByText('Kuzey')).toBeOnTheScreen();
  });

  it('eksik bilgileri belirtir, not yoksa satırı göstermez', async () => {
    await renderWithProviders(
      <ApiaryInfo latitude={null} longitude={null} climateLabel={null} notes={null} />,
    );
    expect(screen.getByText('Konum yok: hava uyarısı gelmez')).toBeOnTheScreen();
    expect(screen.getByText('Seçilmedi')).toBeOnTheScreen();
    expect(screen.queryByText('Notlar')).toBeNull();
  });
});
