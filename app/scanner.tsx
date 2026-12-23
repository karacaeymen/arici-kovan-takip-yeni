import { SessionGate } from '@/features/auth/screens/SessionGate';
import { ScannerScreen } from '@/features/scanner/screens/ScannerScreen';

// Tek ekranlı rota olduğu için oturum kapısı `_layout` yerine burada.
export default function ScannerRoute() {
  return (
    <SessionGate require="signedIn">
      <ScannerScreen />
    </SessionGate>
  );
}
