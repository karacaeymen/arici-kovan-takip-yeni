import { useLocalSearchParams } from 'expo-router';

import { ApiaryDetailScreen } from '@/features/apiary/screens/ApiaryDetailScreen';

export default function ApiaryDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ApiaryDetailScreen id={id} />;
}
