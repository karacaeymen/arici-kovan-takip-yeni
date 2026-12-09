// Renkler (tasarım v3 "Zeytinlik", 2026-12-09, Eymen; docs/tasarim/MOBILE-DESIGN.md). Adlar
// anlamsaldır; koyu tema sonradan aynı adlarla eklenebilir. Zeytin ana renk, bal yalnızca küçük
// vurgularda (kovan plakası, logo). Durum renkleri tek başına anlam taşımaz: her zaman ikon ve
// metinle birlikte kullanılır.
export const colors = {
  // Marka
  /** Koyu zeytin: birincil düğme, seçili çip. */
  primary: '#33402F',
  primaryPressed: '#252F22',
  /** Zeytin zemin üstündeki yazı ve ikon. */
  onPrimary: '#FFFFFF',
  /** Zeytin dolgulu öğelerin kenarlığı (dolguyla aynı). */
  primaryBorder: '#33402F',
  /** Açık zeytin: etkin sekme, kod kutusu, seçili zemin. */
  primarySoft: '#E3E8D9',
  /** Açık zeytin zemin üstündeki yazı. */
  onPrimarySoft: '#25301F',
  /** Bal: yalnızca kovan plakası ve logo zemini. */
  honeySoft: '#F3E3BF',
  /** Bal zemin üstündeki yazı ve ikon. */
  onHoneySoft: '#5A3F00',
  /** Zeytin grisi: ikonlar, metin düğmesi, geri, onay kutusu, ilerleme. */
  secondary: '#46553F',
  secondaryPressed: '#33402F',
  onSecondary: '#FFFFFF',

  // Zemin ve çizgi
  background: '#F5F5EF',
  surface: '#FFFFFF',
  /** Basılı zemin. */
  surfaceAlt: '#ECEEE4',
  /** İnce ayırıcı, kart kenarı (süs; dokunulabilir öğenin sınırı değil). */
  border: '#DCDDD2',
  /** Giriş kutusu kenarlığı (3:1 üstü). */
  borderStrong: '#7A8073',

  // Metin
  text: '#1E231C',
  textMuted: '#5B6356',
  textDisabled: '#9EA398',
  disabledBackground: '#E6E7DE',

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
  scrim: 'rgba(30, 35, 28, 0.55)',
} as const;
