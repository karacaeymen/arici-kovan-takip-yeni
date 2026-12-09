import { BlurTargetView } from 'expo-blur';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';

// Android'de cam için bulanıklık kaynağı (tasarım v4 "Bal, cam"). expo-blur Android'de yalnızca
// `BlurTargetView` içindeki içeriği bulanıklaştırabilir; cam yüzey (başlık, sekme çubuğu) bu hedefin
// dışında olmalıdır. Her sekme ekranı kendi hedefine sarılır; odaktaki ekran hedefini sağlayıcıya
// bildirir, `GlassSurface` de onu bulanıklaştırır. iOS ve web'de hedef gerekmez, içerik aynen çizilir.

export type GlassTargetRef = RefObject<ComponentRef<typeof View> | null>;

interface GlassTargetValue {
  target: GlassTargetRef | null;
  setTarget: (target: GlassTargetRef) => void;
}

const GlassTargetContext = createContext<GlassTargetValue>({ target: null, setTarget: () => {} });

export function GlassTargetProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<GlassTargetRef | null>(null);
  const value = useMemo(() => ({ target, setTarget }), [target]);
  return <GlassTargetContext.Provider value={value}>{children}</GlassTargetContext.Provider>;
}

/** Odaktaki ekranın bulanıklık hedefi; yoksa `null` (cam düz renge düşer). */
export function useGlassTarget(): GlassTargetRef | null {
  return useContext(GlassTargetContext).target;
}

export interface GlassTargetProps {
  /** Ekran odaktayken `true`: cam yüzeyler bu ekranın içeriğini bulanıklaştırır. */
  focused: boolean;
  children: ReactNode;
}

export function GlassTarget({ focused, children }: GlassTargetProps) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { setTarget } = useContext(GlassTargetContext);
  useEffect(() => {
    if (focused && Platform.OS === 'android') setTarget(ref);
  }, [focused, setTarget]);
  if (Platform.OS !== 'android') return <>{children}</>;
  return (
    <BlurTargetView ref={ref} style={styles.fill}>
      {children}
    </BlurTargetView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
