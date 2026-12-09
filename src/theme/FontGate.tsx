import { SchibstedGrotesk_400Regular } from '@expo-google-fonts/schibsted-grotesk/400Regular';
import { SchibstedGrotesk_600SemiBold } from '@expo-google-fonts/schibsted-grotesk/600SemiBold';
import { SchibstedGrotesk_700Bold } from '@expo-google-fonts/schibsted-grotesk/700Bold';
import { useFonts } from 'expo-font';
import type { ReactNode } from 'react';

// Uygulamanın yazı tipini (Schibsted Grotesk 400/600/700; tasarım v3 "Zeytinlik") açılışta
// yükler; yüklenene kadar ekran çizilmez. Yükleme başarısız olursa uygulama sistem yazı tipiyle
// açılır (kayıt yapmayı engellemez). Kalınlıklar ayrı ayrı import edilir: paketin kökünden almak
// bütün dosyaları uygulamaya ekler. Kök `_layout.tsx` bununla sarılır (TODO.md T0.8).

export function FontGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts({
    SchibstedGrotesk_400Regular,
    SchibstedGrotesk_600SemiBold,
    SchibstedGrotesk_700Bold,
  });
  if (!loaded && !error) return null;
  return <>{children}</>;
}
