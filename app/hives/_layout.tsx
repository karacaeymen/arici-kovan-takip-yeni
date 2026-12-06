import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { hiveBulkCreateTitle } from '@/features/hive/screens/HiveBulkCreateScreen';
import { hiveCreateTitle } from '@/features/hive/screens/HiveCreateScreen';
import { reportScreenError } from '@/lib/observability/report';

const onError = reportScreenError('hive');
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={onError} />;
}

// Kovan ekranları (T2.3): sekmelerin dışında, geri düğmeli; arılık detayından açılır.
export default function HivesLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="new" options={{ title: hiveCreateTitle() }} />
        <Stack.Screen name="bulk-new" options={{ title: hiveBulkCreateTitle() }} />
      </Stack>
    </SessionGate>
  );
}
