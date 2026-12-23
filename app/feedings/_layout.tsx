import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { feedingCreateTitle } from '@/features/feeding/screens/FeedingCreateScreen';
import { stackProps } from '@/features/settings/screens/StackHeader';
import { reportScreenError } from '@/lib/observability/report';

const onError = reportScreenError('feeding');
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={onError} />;
}

// Besleme ekranları (T3.4): sekmelerin dışında, geri düğmeli.
export default function FeedingsLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack {...stackProps()}>
        <Stack.Screen name="new" options={{ title: feedingCreateTitle() }} />
      </Stack>
    </SessionGate>
  );
}
