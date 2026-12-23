import { useLocalSearchParams } from 'expo-router';

import { QrPrintScreen } from '@/features/hive/screens/QrPrintScreen';

// Etiketi basılacak kovanlar `ids` parametresinde virgülle ayrılmış kimliklerdir.
export default function QrPrintRoute() {
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  return <QrPrintScreen hiveIds={ids ? ids.split(',') : []} />;
}
