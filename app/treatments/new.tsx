import { useLocalSearchParams } from 'expo-router';

import { TreatmentCreateScreen } from '@/features/treatment/screens/TreatmentCreateScreen';

// İlaçlanacak kovanlar `ids` parametresinde virgülle ayrılmış kimliklerdir (tek ya da toplu).
export default function TreatmentCreateRoute() {
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  return <TreatmentCreateScreen hiveIds={ids ? ids.split(',') : []} />;
}
