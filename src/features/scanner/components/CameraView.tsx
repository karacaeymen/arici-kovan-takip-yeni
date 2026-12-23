import { CameraView as ExpoCameraView } from 'expo-camera';
import { StyleSheet } from 'react-native';

// Tam ekran arka kamera; yalnızca QR okur (TODO.md T2.8). Fotoğraf ya da görüntü kaydedilmez.

// Sabit nesne: her çizimde yeni ayar nesnesi verilirse Android'de tarayıcı yeniden kurulabilir.
const SCANNER_SETTINGS = { barcodeTypes: ['qr' as const] };

export interface CameraViewProps {
  onScan: (text: string) => void;
  onError: () => void;
}

export function CameraView({ onScan, onError }: CameraViewProps) {
  return (
    <ExpoCameraView
      style={StyleSheet.absoluteFill}
      facing="back"
      barcodeScannerSettings={SCANNER_SETTINGS}
      onBarcodeScanned={({ data }) => onScan(data)}
      onMountError={onError}
    />
  );
}
