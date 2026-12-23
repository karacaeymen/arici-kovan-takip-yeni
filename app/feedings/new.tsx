import { useLocalSearchParams } from 'expo-router';

import { FeedingCreateScreen } from '@/features/feeding/screens/FeedingCreateScreen';

// Beslenecek kovanlar `ids` parametresinde virgülle ayrılmış kimliklerdir (tek ya da toplu).
export default function FeedingCreateRoute() {
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  return <FeedingCreateScreen hiveIds={ids ? ids.split(',') : []} />;
}
