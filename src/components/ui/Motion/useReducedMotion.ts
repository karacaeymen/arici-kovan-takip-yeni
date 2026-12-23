import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Telefonda "hareketi azalt" açık mı (tasarım v5)? Açıksa süs animasyonları hiç başlamaz, her şey
// son hâliyle çizilir. Ayar bilinene kadar `true` döner: hareket istemeyen kişi bir an bile
// kıpırtı görmesin. Ayar uygulama açıkken değişirse animasyonlar durur ya da başlar.

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduced(value);
      })
      // Ayar okunamazsa hareketsiz kalınır.
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}
