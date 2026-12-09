import type { TextStyle } from 'react-native';

// Yazı (tasarım v3 "Zeytinlik", 2026-12-09; docs/tasarim/MOBILE-DESIGN.md). Tek aile:
// Schibsted Grotesk (Türkçe karakterleri destekler). Başlıklar kalın ve hafif sıkı, gövde normal.
// Kalınlık `fontWeight` ile değil yazı tipi dosyasıyla verilir: Android'de özel yazı tipiyle
// `fontWeight` birlikte kullanılınca yanlış dosya seçilebilir. Gövde en az 17.

export const fonts = {
  regular: 'SchibstedGrotesk_400Regular',
  semibold: 'SchibstedGrotesk_600SemiBold',
  bold: 'SchibstedGrotesk_700Bold',
  /** Ekran ve bölüm başlıkları. */
  display: 'SchibstedGrotesk_700Bold',
} as const;

export const typography = {
  /** Ekran başlığı. */
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  /** Bölüm başlığı (ör. "Hesap", "Önceki kraliçeler"). */
  heading: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  /** Kart başlığı. */
  subtitle: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 26 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, letterSpacing: 0.1 },
  /** Yardımcı metin: açıklama, alt satır. */
  caption: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  captionStrong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  /** Kısa etiket: sekme adı, durum etiketi. */
  label: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, letterSpacing: 0.1 },
  /** Sayılar (sayaç, kovan numarası): sabit genişlikli rakamlar. */
  number: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'] },
  button: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, letterSpacing: 0.1 },
} as const satisfies Record<string, TextStyle>;
