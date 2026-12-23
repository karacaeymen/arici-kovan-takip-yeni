import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { useReducedMotion } from './useReducedMotion';

// Sürekli dönen süs animasyonlarının ortak saati (tasarım v5: uçan arı, sallanan kovan, dönen
// güneş). 0'dan 1'e `duration` sürede gider ve başa döner; bileşen bunu `interpolate` ile harekete
// çevirir. Hareketi azalt açıksa değer `rest`te durur (öğe son/sakin hâlinde çizilir).

export interface LoopOptions {
  duration: number;
  /** Başlamadan önce bekleme (ms): yan yana öğeler aynı anda kıpırdamasın. */
  delay?: number;
  /** Hareket yokken durulacak değer (0–1). */
  rest?: number;
  /** `linear`: dönme ve kanat çırpma; varsayılan yumuşak gidiş-dönüş. */
  easing?: 'linear' | 'smooth';
}

export function useLoop({ duration, delay = 0, rest = 0, easing = 'smooth' }: LoopOptions) {
  const reduced = useReducedMotion();
  const value = useState(() => new Animated.Value(rest))[0];
  useEffect(() => {
    if (reduced) {
      value.setValue(rest);
      return undefined;
    }
    value.setValue(0);
    const loop = Animated.loop(
      Animated.timing(value, {
        toValue: 1,
        duration,
        delay,
        easing: easing === 'linear' ? Easing.linear : Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, value, duration, delay, rest, easing]);
  return value;
}
