import { Linking } from 'react-native';

import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { weatherView } from '@/test-utils/weather-view-mock';

import { useWeather } from '../hooks/useWeather';

import { WeatherDetailScreen, weatherDetailTitle } from './WeatherDetailScreen';

jest.mock('../hooks/useWeather', () => ({ useWeather: jest.fn() }));
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseWeather = jest.mocked(useWeather);

const show = () => renderWithProviders(<WeatherDetailScreen apiaryId={IDS.apiary} />);

describe('WeatherDetailScreen', () => {
  it('şu anı, saatleri ve günleri etiketleriyle gösterir', async () => {
    mockUseWeather.mockReturnValue(weatherView());
    await show();

    expect(weatherDetailTitle()).toBe('Hava durumu');
    expect(useWeather).toHaveBeenCalledWith(IDS.apiary);
    expect(screen.getByText('Güncellendi: 10.05.2027 12:20')).toBeOnTheScreen();
    expect(screen.getByLabelText('Hissedilen, 18°')).toBeOnTheScreen();
    expect(screen.getByLabelText('Nem, %55')).toBeOnTheScreen();
    expect(screen.getByLabelText('Rüzgâr, Hamle 15 km/sa, 8 km/sa')).toBeOnTheScreen();
    expect(screen.getByLabelText('Yağış, 0,2 mm')).toBeOnTheScreen();
    expect(screen.getByLabelText('12:00, Yağmurlu, 19°, Yağış %40')).toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        'Bugün, Az bulutlu · Yağış %10 · Rüzgâr 12 km/sa, En çok 22°, en az 10°',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Salı, Durum bilinmiyor, En çok 22°, en az –')).toBeOnTheScreen();
  });

  it('elle yeniler ve kaynağı açar', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const weather = weatherView();
    mockUseWeather.mockReturnValue(weather);
    await show();

    await fireEvent.press(screen.getByRole('button', { name: 'Yenile' }));
    expect(weather.refresh).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: /Open-Meteo\.com \(CC BY 4\.0\)/ }));
    expect(openURL).toHaveBeenCalledWith('https://open-meteo.com/');
  });

  it('saatlik veri ve şu an yoksa yalnızca günleri gösterir', async () => {
    const weather = weatherView();
    mockUseWeather.mockReturnValue({
      ...weather,
      stale: true,
      view: { ...weather.view!, current: null, hours: [] },
    });
    await show();

    expect(screen.getByText(/son tahmin gösteriliyor/)).toBeOnTheScreen();
    expect(screen.queryByText('Önümüzdeki 24 saat')).toBeNull();
    expect(screen.queryByText('Nem')).toBeNull();
    expect(screen.getByText('Günlük tahmin')).toBeOnTheScreen();
  });

  it('tahmin yoksa nedenini söyler; konum yoksa düzenlemeye götürür', async () => {
    mockUseWeather.mockReturnValue(weatherView({ view: null, status: 'location_missing' }));
    await show();

    expect(screen.queryByRole('button', { name: 'Yenile' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Konum ekle' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/apiaries/[id]/edit',
      params: { id: IDS.apiary },
    });
  });
});
