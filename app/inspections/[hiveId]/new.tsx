import { useLocalSearchParams } from 'expo-router';

import { InspectionCreateScreen } from '@/features/inspection/screens/InspectionCreateScreen';

export default function InspectionCreateRoute() {
  const { hiveId } = useLocalSearchParams<{ hiveId: string }>();
  return <InspectionCreateScreen hiveId={hiveId} />;
}
