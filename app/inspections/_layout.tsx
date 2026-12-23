import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { inspectionCreateTitle } from '@/features/inspection/screens/InspectionCreateScreen';
import { inspectionSessionTitle } from '@/features/inspection/screens/InspectionSessionScreen';
import { inspectionSummaryTitle } from '@/features/inspection/screens/InspectionSummaryScreen';
import { stackProps } from '@/features/settings/screens/StackHeader';
import { reportScreenError } from '@/lib/observability/report';

const onError = reportScreenError('inspection');
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={onError} />;
}

// Denetim ekranları (T3.1; toplu denetim T3.2): sekmelerin dışında, geri düğmeli.
export default function InspectionsLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack {...stackProps()}>
        <Stack.Screen name="[hiveId]/new" options={{ title: inspectionCreateTitle() }} />
        <Stack.Screen name="session" options={{ title: inspectionSessionTitle() }} />
        <Stack.Screen name="summary" options={{ title: inspectionSummaryTitle() }} />
      </Stack>
    </SessionGate>
  );
}
