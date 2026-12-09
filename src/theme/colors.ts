// Renkler (tasarım v4 "Bal, cam", 2026-12-09, Eymen; docs/tasarim/MOBILE-DESIGN.md). Adlar
// anlamsaldır; koyu tema sonradan aynı adlarla eklenebilir. Tatlı bal sarısı ana renk, üstünde
// koyu kahve yazı; zemin krem. Durum renkleri tek başına anlam taşımaz: her zaman ikon ve metinle
// birlikte kullanılır.
export const colors = {
  // Marka
  /** Bal sarısı: birincil düğme, yüzen düğme, seçili çip, hava kartı. */
  primary: '#F0B429',
  primaryPressed: '#DDA01A',
  /** Bal zemin üstündeki yazı ve ikon (koyu kahve). */
  onPrimary: '#2A1D00',
  /** Bal dolgulu öğelerin kenarlığı (dolguyla aynı). */
  primaryBorder: '#F0B429',
  /** Açık bal: etkin sekme, kod kutusu, seçili zemin. */
  primarySoft: '#FCE7B6',
  /** Açık bal zemin üstündeki yazı. */
  onPrimarySoft: '#4A3200',
  /** Kovan plakası ve logo zemini. */
  honeySoft: '#FCE6AE',
  /** Plaka ve logo üstündeki yazı ve ikon. */
  onHoneySoft: '#5A3F00',
  /** Koyu bal: ikonlar, metin düğmesi, geri, onay kutusu, ilerleme. */
  secondary: '#6B4A00',
  secondaryPressed: '#4A3200',
  onSecondary: '#FFFFFF',

  // Zemin ve çizgi
  background: '#FCF7EE',
  surface: '#FFFFFF',
  /** Basılı zemin. */
  surfaceAlt: '#FBEFD3',
  /** İnce ayırıcı, kart kenarı (süs; dokunulabilir öğenin sınırı değil). */
  border: '#EFE3CA',
  /** Giriş kutusu kenarlığı (3:1 üstü). */
  borderStrong: '#8A7A5C',

  // Cam yüzeyler (üst başlık, yüzen sekme çubuğu). iOS'ta bulanıklığın üstüne, Android'de
  // bulanıklık yerine düz renk olarak kullanılır (`GlassSurface`).
  glassHeader: 'rgba(252, 247, 238, 0.72)',
  glassBar: 'rgba(255, 255, 255, 0.55)',
  /** Android: bulanıklık yok, altı okunmasın diye neredeyse opak. */
  glassSolid: 'rgba(255, 252, 245, 0.96)',
  glassBorder: 'rgba(255, 255, 255, 0.85)',
  glassHairline: 'rgba(90, 63, 0, 0.08)',

  // Metin
  text: '#2A2114',
  textMuted: '#6B5D45',
  textDisabled: '#ABA08A',
  disabledBackground: '#F1E9D8',

  // Durum
  success: '#2E6B3E',
  successBackground: '#E3F1E6',
  /** Turuncu: uyarı yazısı ve noktası (beyaz ve açık zeminde 4,5:1 üstü). */
  warning: '#9A4300',
  warningBackground: '#FBE3CC',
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
  scrim: 'rgba(42, 33, 20, 0.55)',
} as const;
