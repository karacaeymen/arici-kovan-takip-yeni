import { useLocalSearchParams } from 'expo-router';

import { TreatmentEndScreen } from '@/features/treatment/screens/TreatmentEndScreen';

// Süren ilaçlamaya bitiş günü girme; `id` ilaçlama kaydının kimliğidir.
export default function TreatmentEndRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TreatmentEndScreen treatmentId={id} />;
}
