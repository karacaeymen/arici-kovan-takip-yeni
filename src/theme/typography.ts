import type { TextStyle } from 'react-native';

// Yazı (tasarım v5 "Petek ve cam", 2026-12-23; docs/tasarim/MOBILE-DESIGN.md). İki aile, ikisi de
// Türkçe karakterleri destekler: başlık ve sayılar Fredoka (yuvarlak, sıcak), gövde Nunito.
// Kalınlık `fontWeight` ile değil yazı tipi dosyasıyla verilir: Android'de özel yazı tipiyle
// `fontWeight` birlikte kullanılınca yanlış dosya seçilebilir. Gövde en az 17.

export const fonts = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_700Bold',
  bold: 'Nunito_800ExtraBold',
  /** Ekran, bölüm ve kart başlıkları; sayılar. */
  display: 'Fredoka_600SemiBold',
} as const;

export const typography = {
  /** Ekran başlığı. */
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38 },
  /** Bölüm başlığı (ör. "Hesap", "Önceki kraliçeler"). */
  heading: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  /** Kart başlığı. */
  subtitle: { fontFamily: fonts.display, fontSize: 21, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
  /** Yardımcı metin: açıklama, alt satır. */
  caption: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  captionStrong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  /** Kısa etiket: sekme adı, durum etiketi. */
  label: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18 },
  /** Sayılar (sayaç, kovan numarası): sabit genişlikli rakamlar. */
  number: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 26,
    fontVariant: ['tabular-nums'],
  },
  button: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
} as const satisfies Record<string, TextStyle>;
