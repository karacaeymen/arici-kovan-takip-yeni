import { useRouter } from 'expo-router';

import { WeatherNotice } from '../components/WeatherNotice';
import { WeatherWidget } from '../components/WeatherWidget';
import { useWeather } from '../hooks/useWeather';

/**
 * Özet panelin hava kartı (TODO.md T5.2): veriyi okur, basınca detayı açar. Arılık özelliği hava
 * özelliğini import edemediği için rota bunu `ApiaryDashboardScreen`'e verir; rotalar yalnızca
 * `screens`'i import edebildiği için burada durur.
 */
export function WeatherCard({ apiaryId }: { apiaryId: string }) {
  const router = useRouter();
  const weather = useWeather(apiaryId);

  if (!weather.view) {
    return (
      <WeatherNotice
        status={weather.status}
        refreshing={weather.refreshing}
        onRetry={() => void weather.refresh()}
        onAddLocation={() =>
          router.push({ pathname: '/apiaries/[id]/edit', params: { id: apiaryId } })
        }
      />
    );
  }
  return (
    <WeatherWidget
      current={weather.view.current}
      today={weather.view.today}
      updatedAt={weather.view.updatedAt}
      stale={weather.stale}
      onPress={() => router.push({ pathname: '/weather/[apiaryId]', params: { apiaryId } })}
    />
  );
}
