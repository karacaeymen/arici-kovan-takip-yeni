import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { deleteAccountTitle } from '@/features/settings/screens/DeleteAccountScreen';
import { exportDataTitle } from '@/features/settings/screens/ExportDataScreen';
import { notificationSettingsTitle } from '@/features/settings/screens/NotificationSettingsScreen';
import { syncStatusTitle } from '@/features/settings/screens/SyncStatusScreen';
import { stackProps } from '@/features/settings/screens/StackHeader';
import { reportScreenError } from '@/lib/observability/report';

const onError = reportScreenError('settings');
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={onError} />;
}

// Ayarların alt sayfaları (sekmelerin dışında, geri düğmeli). Oturum ister (T1.7).
export default function SettingsLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack {...stackProps()}>
        <Stack.Screen name="sync-status" options={{ title: syncStatusTitle() }} />
        <Stack.Screen name="notifications" options={{ title: notificationSettingsTitle() }} />
        <Stack.Screen name="export-data" options={{ title: exportDataTitle() }} />
        <Stack.Screen name="delete-account" options={{ title: deleteAccountTitle() }} />
      </Stack>
    </SessionGate>
  );
}
