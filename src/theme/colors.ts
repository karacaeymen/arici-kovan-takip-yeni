// Renkler (TODO.md T0.8; tasarım v2, 2026-12-07). Kaynak: Google Stitch tasarımı
// (docs/tasarim/MOBILE-DESIGN.md "Tasarım v2"). Adlar anlamsaldır; koyu tema sonradan aynı
// adlarla eklenebilir (Stitch koyu paleti de üretti, şimdilik kullanılmıyor).
// Durum renkleri tek başına anlam taşımaz: her zaman ikon ve metinle birlikte kullanılır.
export const colors = {
  // Marka
  /** Bal sarısı: birincil düğme, seçili çip. */
  primary: '#F2A900',
  primaryPressed: '#D99700',
  /** Bal zemin üstündeki yazı ve ikon (8,5:1). */
  onPrimary: '#211B11',
  /** Bal dolgulu öğelerin kenarlığı (dolguyla aynı: tasarımda ayrı kenar yok). */
  primaryBorder: '#F2A900',
  /** Açık bal: kovan plakası, etkin sekme, logo zemini. */
  primarySoft: '#FFEEDA',
  /** Açık bal zemin üstündeki yazı (11,6:1). */
  onPrimarySoft: '#432C00',
  /** Kestane: ikonlar, metin düğmesi, geri, onay kutusu, ilerleme. */
  secondary: '#785923',
  secondaryPressed: '#5E420C',
  onSecondary: '#FFFFFF',

  // Zemin ve çizgi
  background: '#FFF8F3',
  surface: '#FFFFFF',
  /** Basılı zemin. */
  surfaceAlt: '#FFF2E2',
  /** İnce ayırıcı, kart kenarı (süs; dokunulabilir öğenin sınırı değil). */
  border: '#D6C4AC',
  /** Giriş kutusu kenarlığı (3:1 üstü). */
  borderStrong: '#847560',

  // Metin
  text: '#211B11',
  textMuted: '#514533',
  textDisabled: '#9A8C78',
  disabledBackground: '#EEE0D1',

  // Durum
  success: '#2E6B3E',
  successBackground: '#E3F1E6',
  /** Turuncu: Stitch'teki #B85D00, açık bal zeminde de 4,5:1 için biraz koyulaştırıldı. */
  warning: '#8F4700',
  warningBackground: '#FFD391',
  danger: '#BA1A1A',
  dangerBackground: '#FFDAD6',
  dangerPressed: '#93000A',
  onDanger: '#FFFFFF',
  info: '#00668A',
  infoBackground: '#C4E7FF',

  // Kraliçe işareti (uluslararası standart, sabit; yılın son hanesine göre). Tasarımdaki
  // tona değil standarda bağlı kalınır: arıcı diskteki rengi boya kalemiyle karşılaştırır.
  queenWhite: '#FFFFFF',
  queenYellow: '#FFDD00',
  queenRed: '#E0281E',
  queenGreen: '#17803C',
  queenBlue: '#1F6FD0',

  /** Alt sayfa arkasındaki karartma. */
  scrim: 'rgba(33, 27, 17, 0.55)',
} as const;
