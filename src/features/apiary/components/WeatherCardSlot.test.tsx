import { Text } from 'react-native';

import { renderWithProviders, screen } from '@/test-utils/render';

import { WeatherCardSlot } from './WeatherCardSlot';

describe('WeatherCardSlot', () => {
  it('hava kartı gelene kadar yakında olacağını söyler', async () => {
    await renderWithProviders(<WeatherCardSlot />);
    expect(screen.getByRole('header', { name: 'Hava durumu' })).toBeOnTheScreen();
    expect(screen.getByText('Arılığın hava durumu yakında burada olacak.')).toBeOnTheScreen();
  });

  it('verilen hava kartını yer tutucunun yerine gösterir', async () => {
    await renderWithProviders(
      <WeatherCardSlot>
        <Text>Bugün 18°</Text>
      </WeatherCardSlot>,
    );
    expect(screen.getByText('Bugün 18°')).toBeOnTheScreen();
    expect(screen.queryByText('Arılığın hava durumu yakında burada olacak.')).toBeNull();
  });
});
