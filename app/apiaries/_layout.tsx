import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { apiaryCreateTitle } from '@/features/apiary/screens/ApiaryCreateScreen';
import { apiaryDetailTitle } from '@/features/apiary/screens/ApiaryDetailScreen';
import { apiaryEditTitle } from '@/features/apiary/screens/ApiaryEditScreen';
import { stackScreenOptions } from '@/features/settings/screens/StackHeader';
import { reportScreenError } from '@/lib/observability/report';

const onError = reportScreenError('apiary');
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={onError} />;
}

// Arılık ekranları (T2.2): sekmelerin dışında, geri düğmeli. Ekleme alttan açılan modaldır.
export default function ApiariesLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="new" options={{ title: apiaryCreateTitle(), presentation: 'modal' }} />
        <Stack.Screen name="[id]/index" options={{ title: apiaryDetailTitle() }} />
        <Stack.Screen name="[id]/edit" options={{ title: apiaryEditTitle() }} />
      </Stack>
    </SessionGate>
  );
}
