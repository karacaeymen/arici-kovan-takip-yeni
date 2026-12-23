import { useLocalSearchParams } from 'expo-router';

import { HiveRelocateScreen } from '@/features/hive/screens/HiveRelocateScreen';

// Taşınacak kovanlar `ids` parametresinde virgülle ayrılmış kimliklerdir (tek ya da toplu).
export default function HiveRelocateRoute() {
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  return <HiveRelocateScreen hiveIds={ids ? ids.split(',') : []} />;
}
