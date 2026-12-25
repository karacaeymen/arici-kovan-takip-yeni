import { useLocalSearchParams } from 'expo-router';

import { ApiaryDashboardScreen } from '@/features/apiary/screens/ApiaryDashboardScreen';
import { WeatherCard } from '@/features/weather/screens/WeatherCard';

export default function ApiaryDashboardRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ApiaryDashboardScreen id={id} weatherCard={<WeatherCard apiaryId={id} />} />;
}
