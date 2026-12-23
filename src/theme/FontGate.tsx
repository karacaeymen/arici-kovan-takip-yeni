import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { Nunito_900Black } from '@expo-google-fonts/nunito/900Black';
import { useFonts } from 'expo-font';
import type { ReactNode } from 'react';

// Uygulamanın yazı tiplerini (Nunito 900 başlık, 400/700/800 gövde; tasarım v5)
// açılışta yükler; yüklenene kadar ekran çizilmez. Yükleme başarısız olursa uygulama sistem yazı
// tipiyle açılır (kayıt yapmayı engellemez). Kalınlıklar ayrı ayrı import edilir: paketin kökünden
// almak bütün dosyaları uygulamaya ekler. Kök `_layout.tsx` bununla sarılır (TODO.md T0.8).

export function FontGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts({
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });
  if (!loaded && !error) return null;
  return <>{children}</>;
}
