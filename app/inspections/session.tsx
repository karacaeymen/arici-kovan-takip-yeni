import { useLocalSearchParams } from 'expo-router';

import { InspectionSessionScreen } from '@/features/inspection/screens/InspectionSessionScreen';

export default function InspectionSessionRoute() {
  const { apiaryId, hiveId } = useLocalSearchParams<{ apiaryId?: string; hiveId?: string }>();
  return <InspectionSessionScreen apiaryId={apiaryId} hiveId={hiveId} />;
}
