import { Stack, type ErrorBoundaryProps } from 'expo-router';

import { ErrorBoundary as ErrorScreen } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { SessionGate } from '@/features/auth/screens/SessionGate';
import { stackProps } from '@/features/settings/screens/StackHeader';
import { weatherDetailTitle } from '@/features/weather/screens/WeatherDetailScreen';
import { reportScreenError } from '@/lib/observability/report';

const onError = reportScreenError('weather');
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} onError={onError} />;
}

// Hava detayı (T5.2): sekmelerin dışında, geri düğmeli.
export default function WeatherLayout() {
  return (
    <SessionGate require="signedIn">
      <Stack {...stackProps()}>
        <Stack.Screen name="[apiaryId]" options={{ title: weatherDetailTitle() }} />
      </Stack>
    </SessionGate>
  );
}
