import { useLocalSearchParams } from 'expo-router';

import { SessionGate } from '@/features/auth/screens/SessionGate';
import { ScannerScreen } from '@/features/scanner/screens/ScannerScreen';

// Tek ekranlı rota olduğu için oturum kapısı `_layout` yerine burada.
export default function ScannerRoute() {
  const { purpose } = useLocalSearchParams<{ purpose?: string }>();
  return (
    <SessionGate require="signedIn">
      <ScannerScreen purpose={purpose === 'session' ? 'session' : undefined} />
    </SessionGate>
  );
}
