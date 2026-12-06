import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { hiveBulkCreateTitle } from '@/features/hive/screens/HiveBulkCreateScreen';
import { hiveCreateTitle } from '@/features/hive/screens/HiveCreateScreen';
import { hiveListTitle } from '@/features/hive/screens/HiveListScreen';
import { reportScreenError } from '@/lib/observability/report';

const onError = reportScreenError('hive');
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={onError} />;
}

// Kovan ekranları (T2.3–T2.4): sekmelerin dışında, geri düğmeli; arılık detayından açılır.
export default function HivesLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="index" options={{ title: hiveListTitle() }} />
        <Stack.Screen name="new" options={{ title: hiveCreateTitle() }} />
        <Stack.Screen name="bulk-new" options={{ title: hiveBulkCreateTitle() }} />
      </Stack>
    </SessionGate>
  );
}
