import { useLocalSearchParams } from 'expo-router';

import { WeatherDetailScreen } from '@/features/weather/screens/WeatherDetailScreen';

export default function WeatherDetailRoute() {
  const { apiaryId } = useLocalSearchParams<{ apiaryId: string }>();
  return <WeatherDetailScreen apiaryId={apiaryId} />;
}
