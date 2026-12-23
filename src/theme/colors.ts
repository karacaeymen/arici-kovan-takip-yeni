// Renkler (tasarım v5 "Petek ve cam", 2026-12-23, Eymen; docs/tasarim/MOBILE-DESIGN.md). Adlar
// anlamsaldır; koyu tema sonradan aynı adlarla eklenebilir. Bal sarısı ana renk, üstünde koyu
// kahve yazı; zemin sıcak krem, üstünde ince petek deseni ve buzlu cam kartlar. Durum renkleri tek başına anlam taşımaz: her zaman ikon ve metinle
// birlikte kullanılır.
export const colors = {
  // Marka
  /** Bal sarısı: birincil düğme, yüzen düğme, seçili çip, hava kartı. */
  primary: '#F2A900',
  primaryPressed: '#D99700',
  /** Bal zemin üstündeki yazı ve ikon (koyu kahve). */
  onPrimary: '#211B11',
  /** Bal dolgulu öğelerin kenarlığı (dolguyla aynı). */
  primaryBorder: '#F2A900',
  /** Açık bal: etkin sekme, kod kutusu, seçili zemin. */
  primarySoft: '#FFE2B0',
  /** Açık bal zemin üstündeki yazı. */
  onPrimarySoft: '#432C00',
  /** Kovan plakası ve logo zemini. */
  honeySoft: '#FBE1A6',
  /** Plaka ve logo üstündeki yazı ve ikon. */
  onHoneySoft: '#432C00',
  /** Koyu bal: ikonlar, metin düğmesi, geri, onay kutusu, ilerleme. */
  secondary: '#785923',
  secondaryPressed: '#432C00',
  onSecondary: '#FFFFFF',

  // Zemin ve çizgi
  background: '#FFF8F3',
  surface: '#FFFFFF',
  /** Basılı zemin. */
  surfaceAlt: '#FCEBD2',
  /** İnce ayırıcı, kart kenarı (süs; dokunulabilir öğenin sınırı değil). */
  border: '#EADBC6',
  /** Giriş kutusu kenarlığı (3:1 üstü). */
  borderStrong: '#847560',

  // Cam yüzeyler (üst başlık, yüzen sekme çubuğu). iOS'ta bulanıklığın üstüne, Android'de
  // bulanıklık yerine düz renk olarak kullanılır (`GlassSurface`).
  glassHeader: 'rgba(252, 247, 238, 0.72)',
  glassBar: 'rgba(255, 255, 255, 0.55)',
  /** Android: bulanıklık yok, altı okunmasın diye neredeyse opak. */
  glassSolid: 'rgba(255, 252, 245, 0.96)',
  glassBorder: 'rgba(255, 255, 255, 0.85)',
  glassHairline: 'rgba(90, 63, 0, 0.08)',
  /** Buzlu cam kart (v5): krem zemin ve petek deseni hafifçe görünür. */
  glassCard: 'rgba(255, 255, 255, 0.62)',
  /** Cam düğme ve çip (v5). */
  glassButton: 'rgba(255, 255, 255, 0.55)',
  glassButtonPressed: 'rgba(255, 255, 255, 0.85)',
  /** Bal düğmenin üst kenarındaki parlaklık. */
  honeyEdge: 'rgba(255, 255, 255, 0.7)',
  /** Cam kırmızı düğmenin kenarı (çıkış, kraliçe yok). */
  dangerEdge: 'rgba(186, 26, 26, 0.55)',

  // Petek (v5): altıgen şekiller, desen ve süsler.
  /** Bal geçişinin açık ucu (altıgen logo, etkin sekme, aktif kovan plakası). */
  honeyLight: '#FFC840',
  /** Açık bal tonu: altıgen ikon zemini, ilerleme izi. */
  honeyTint: 'rgba(242, 169, 0, 0.22)',
  /** Arka plandaki petek çizgileri. */
  honeycombLine: 'rgba(242, 169, 0, 0.2)',
  /** Arka plandaki yumuşak bal lekeleri. */
  honeyGlow: '#FFD391',
  honeyGlowSoft: '#FFE2B0',
  /** Petek gözü: yavru ve boş göz; durumu ölü/satılmış kovan plakası. */
  broodCell: '#9C5B16',
  emptyCell: '#E4D3BF',

  // Metin
  text: '#211B11',
  textMuted: '#514533',
  textDisabled: '#ABA08A',
  disabledBackground: '#F1E9D8',

  // Durum
  success: '#2E6B3E',
  successBackground: '#E3F1E6',
  /** Turuncu: uyarı yazısı ve noktası (beyaz ve açık zeminde 4,5:1 üstü). */
  warning: '#8F4700',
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
