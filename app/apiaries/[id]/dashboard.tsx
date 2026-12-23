import { useLocalSearchParams } from 'expo-router';

import { ApiaryDashboardScreen } from '@/features/apiary/screens/ApiaryDashboardScreen';

export default function ApiaryDashboardRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ApiaryDashboardScreen id={id} />;
}
