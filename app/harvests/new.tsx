import { useLocalSearchParams } from 'expo-router';

import { HarvestCreateScreen } from '@/features/harvest/screens/HarvestCreateScreen';

// Sağılan kovanlar `ids` parametresinde virgülle ayrılmış kimliklerdir (tek ya da toplu).
export default function HarvestCreateRoute() {
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  return <HarvestCreateScreen hiveIds={ids ? ids.split(',') : []} />;
}
