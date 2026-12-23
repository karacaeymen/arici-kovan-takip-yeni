import { useLocalSearchParams } from 'expo-router';

import { HiveDetailScreen } from '@/features/hive/screens/HiveDetailScreen';

export default function HiveDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <HiveDetailScreen hiveId={id} />;
}
