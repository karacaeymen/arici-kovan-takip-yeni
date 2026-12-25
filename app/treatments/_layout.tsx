import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { stackProps } from '@/features/settings/screens/StackHeader';
import { treatmentCreateTitle } from '@/features/treatment/screens/TreatmentCreateScreen';
import { treatmentEndTitle } from '@/features/treatment/screens/TreatmentEndScreen';
import { reportScreenError } from '@/lib/observability/report';

const onError = reportScreenError('treatment');
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={onError} />;
}

// İlaçlama ekranları (T3.3): sekmelerin dışında, geri düğmeli.
export default function TreatmentsLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack {...stackProps()}>
        <Stack.Screen name="new" options={{ title: treatmentCreateTitle() }} />
        <Stack.Screen name="[id]/end" options={{ title: treatmentEndTitle() }} />
      </Stack>
    </SessionGate>
  );
}
