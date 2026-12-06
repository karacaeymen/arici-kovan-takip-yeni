import { useLocalSearchParams } from 'expo-router';

import { HiveListScreen } from '@/features/hive/screens/HiveListScreen';

export default function HiveListRoute() {
  const { apiaryId } = useLocalSearchParams<{ apiaryId?: string }>();
  return <HiveListScreen apiaryId={apiaryId ?? null} />;
}
