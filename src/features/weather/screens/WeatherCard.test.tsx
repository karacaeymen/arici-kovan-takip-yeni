import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { weatherView } from '@/test-utils/weather-view-mock';

import { useWeather } from '../hooks/useWeather';

import { WeatherCard } from './WeatherCard';

jest.mock('../hooks/useWeather', () => ({ useWeather: jest.fn() }));
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseWeather = jest.mocked(useWeather);

beforeEach(() => jest.clearAllMocks());

describe('WeatherCard', () => {
  it('havayı tek düğme olarak okutur ve basınca detayı açar', async () => {
    mockUseWeather.mockReturnValue(weatherView());
    await renderWithProviders(<WeatherCard apiaryId={IDS.apiary} />);

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Hava durumu, 19°, Açık, En çok 22°, en az 10°, Güncellendi: 10.05.2027 12:20. Ayrıntıyı aç',
      }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/weather/[apiaryId]',
      params: { apiaryId: IDS.apiary },
    });
  });

  it('yeni tahmin alınamadıysa son tahmini güncellenme zamanıyla gösterir', async () => {
    mockUseWeather.mockReturnValue(weatherView({ stale: true }));
    await renderWithProviders(<WeatherCard apiaryId={IDS.apiary} />);

    expect(screen.getByText('19°')).toBeOnTheScreen();
    expect(screen.getByText('Yeni tahmin alınamadı; son tahmin gösteriliyor.')).toBeOnTheScreen();
    expect(screen.getByText('Güncellendi: 10.05.2027 12:20')).toBeOnTheScreen();
  });

  it('konum yoksa arılık düzenlemeye götürür ve tekrar denetir', async () => {
    const weather = weatherView({ view: null, status: 'location_missing' });
    mockUseWeather.mockReturnValue(weather);
    await renderWithProviders(<WeatherCard apiaryId={IDS.apiary} />);

    expect(screen.getByText(/arılığın konumu gerekli/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Konum ekle' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/apiaries/[id]/edit',
      params: { id: IDS.apiary },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(weather.refresh).toHaveBeenCalledTimes(1);
  });

  it('yüklenirken düğme göstermez; veri ya da arılık yoksa nedenini söyler', async () => {
    mockUseWeather.mockReturnValue(weatherView({ view: null, status: 'loading' }));
    const { rerender } = await renderWithProviders(<WeatherCard apiaryId={IDS.apiary} />);
    expect(screen.getByText('Hava durumu alınıyor…')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();

    mockUseWeather.mockReturnValue(weatherView({ view: null, status: 'unavailable' }));
    await rerender(<WeatherCard apiaryId={IDS.apiary} />);
    expect(screen.getByText(/Hava durumu alınamadı/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Konum ekle' })).toBeNull();

    mockUseWeather.mockReturnValue(weatherView({ view: null, status: 'apiary_not_found' }));
    await rerender(<WeatherCard apiaryId={IDS.apiary} />);
    expect(screen.getByText(/sunucuda bulunamadı/)).toBeOnTheScreen();
  });
});
