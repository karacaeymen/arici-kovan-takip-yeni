import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { hiveBulkCreateTitle } from '@/features/hive/screens/HiveBulkCreateScreen';
import { hiveDetailTitle } from '@/features/hive/screens/HiveDetailScreen';
import { hiveCreateTitle } from '@/features/hive/screens/HiveCreateScreen';
import { hiveListTitle } from '@/features/hive/screens/HiveListScreen';
import { hiveRelocateTitle } from '@/features/hive/screens/HiveRelocateScreen';
import { qrPrintTitle } from '@/features/hive/screens/QrPrintScreen';
import { queenHistoryTitle } from '@/features/queen/screens/QueenHistoryScreen';
import { stackProps } from '@/features/settings/screens/StackHeader';
import { reportScreenError } from '@/lib/observability/report';

export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={reportScreenError('hive')} />;
}

// Kovan ekranları (T2.3–T3.6): sekmelerin dışında, geri düğmeli; arılık detayından açılır.
export default function HivesLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack {...stackProps()}>
        <Stack.Screen name="index" options={{ title: hiveListTitle() }} />
        <Stack.Screen name="new" options={{ title: hiveCreateTitle() }} />
        <Stack.Screen name="bulk-new" options={{ title: hiveBulkCreateTitle() }} />
        <Stack.Screen name="relocate" options={{ title: hiveRelocateTitle() }} />
        <Stack.Screen name="qr-print" options={{ title: qrPrintTitle() }} />
        <Stack.Screen name="[id]/index" options={{ title: hiveDetailTitle() }} />
        <Stack.Screen name="[id]/queen" options={{ title: queenHistoryTitle() }} />
      </Stack>
    </SessionGate>
  );
}
