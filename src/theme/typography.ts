import type { TextStyle } from 'react-native';

// Yazı (TODO.md T0.8; tasarım v2, docs/tasarim/MOBILE-DESIGN.md). Gövde ve etiketler PT Sans,
// ekran ve bölüm başlıkları PT Serif (Stitch tasarımındaki "PT Serif Caption"ın kalın kesimi
// olmadığı için aynı ailenin kalın serifi). İkisi de Türkçe karakterleri destekler.
// Kalınlık `fontWeight` ile değil yazı tipi dosyasıyla verilir: Android'de özel yazı tipiyle
// `fontWeight` birlikte kullanılınca yanlış dosya seçilebilir. Gövde en az 17.

export const fonts = {
  regular: 'PTSans_400Regular',
  /** PT Sans'ın yarı kalını yok; kalın kesim kullanılır. */
  semibold: 'PTSans_700Bold',
  bold: 'PTSans_700Bold',
  /** Ekran ve bölüm başlıkları. */
  display: 'PTSerif_700Bold',
} as const;

export const typography = {
  /** Ekran başlığı. */
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 36, letterSpacing: -0.2 },
  /** Bölüm başlığı (ör. "Hesap", "Önceki kraliçeler"). */
  heading: { fontFamily: fonts.display, fontSize: 24, lineHeight: 32 },
  /** Kart başlığı. */
  subtitle: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 26 },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, letterSpacing: 0.1 },
  /** Yardımcı metin: açıklama, alt satır. */
  caption: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  captionStrong: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  /** Kısa etiket: sekme adı, durum etiketi. */
  label: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, letterSpacing: 0.1 },
  /** Sayılar (sayaç, kovan numarası): sabit genişlikli rakamlar. */
  number: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'] },
  button: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, letterSpacing: 0.1 },
} as const satisfies Record<string, TextStyle>;
