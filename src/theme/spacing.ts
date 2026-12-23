// Boşluk ve ölçüler (TODO.md T0.8; tasarım v2, docs/tasarim/MOBILE-DESIGN.md).
// Ölçek: 4, 8, 12, 16, 20, 24, 32, 40. Ekran kenarı 20.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  screen: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

/** Saha kullanımı: eldivenle basılabilecek en küçük dokunma alanı. */
export const MIN_TOUCH_SIZE = 56;
/** Düğme ve giriş kutusu yüksekliği. */
export const CONTROL_HEIGHT = 56;
/** Sekme çubuğu yüksekliği (alt güvenli alan hariç). Cam çubuk yüzer: altında 8, ekran kenarından 16 (v5). */
export const TAB_BAR_HEIGHT = 74;
/** Sekme ekranlarında içeriğin altına bırakılacak boşluk (alt güvenli alan hariç): yüzen çubuk,
 * altındaki boşluk ve bir nefes payı. Liste son öğesi çubuğun altında kalmasın. */
export const TAB_BAR_CLEARANCE = TAB_BAR_HEIGHT + 8 + 16;
/** Basılı haldeki küçülme: dokunmanın "duyulduğunu" gösterir (animasyon değil, anlık). */
export const PRESS_SCALE = 0.96;
/** Dokunulabilir öğelerin (giriş, ikincil düğme, çip) kenarlık kalınlığı. */
export const CONTROL_BORDER = 2;
