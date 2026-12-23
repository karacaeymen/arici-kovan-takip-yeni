import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { harvestCreateTitle } from '@/features/harvest/screens/HarvestCreateScreen';
import { stackProps } from '@/features/settings/screens/StackHeader';
import { reportScreenError } from '@/lib/observability/report';

const onError = reportScreenError('harvest');
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={onError} />;
}

// Bal sağımı ekranları (T3.5): sekmelerin dışında, geri düğmeli.
export default function HarvestsLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack {...stackProps()}>
        <Stack.Screen name="new" options={{ title: harvestCreateTitle() }} />
      </Stack>
    </SessionGate>
  );
}
