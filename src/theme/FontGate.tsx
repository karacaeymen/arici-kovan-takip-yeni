import { PTSans_400Regular } from '@expo-google-fonts/pt-sans/400Regular';
import { PTSans_700Bold } from '@expo-google-fonts/pt-sans/700Bold';
import { PTSerif_700Bold } from '@expo-google-fonts/pt-serif/700Bold';
import { useFonts } from 'expo-font';
import type { ReactNode } from 'react';

// Uygulamanın yazı tiplerini (PT Sans 400/700, başlıklar için PT Serif 700) açılışta yükler;
// yüklenene kadar ekran çizilmez. Yükleme başarısız olursa uygulama sistem yazı tipiyle açılır
// (kayıt yapmayı engellemez). Kalınlıklar ayrı ayrı import edilir: paketin kökünden almak bütün
// dosyaları uygulamaya ekler. Kök `_layout.tsx` bununla sarılır (TODO.md T0.8).

export function FontGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts({ PTSans_400Regular, PTSans_700Bold, PTSerif_700Bold });
  if (!loaded && !error) return null;
  return <>{children}</>;
}
