import { useLocalSearchParams } from 'expo-router';

import { HiveCreateScreen } from '@/features/hive/screens/HiveCreateScreen';

export default function HiveCreateRoute() {
  const { apiaryId } = useLocalSearchParams<{ apiaryId: string }>();
  return <HiveCreateScreen apiaryId={apiaryId} />;
}
