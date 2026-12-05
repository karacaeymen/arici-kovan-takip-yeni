import { useLocalSearchParams } from 'expo-router';

import { HiveBulkCreateScreen } from '@/features/hive/screens/HiveBulkCreateScreen';

export default function HiveBulkCreateRoute() {
  const { apiaryId } = useLocalSearchParams<{ apiaryId: string }>();
  return <HiveBulkCreateScreen apiaryId={apiaryId} />;
}
