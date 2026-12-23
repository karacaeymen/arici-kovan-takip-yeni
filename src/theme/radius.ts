// Köşe (tasarım v5 "Petek ve cam"; docs/tasarim/MOBILE-DESIGN.md).
// 8 küçük iç öğe · 12 plaka · 16 küçük kutular (kod kutusu, sayaç, seçim) · 24 satır kartı ve alt
// sayfa · 28 büyük cam kart · tam yuvarlak (hap): düğme, giriş, çip, sekme çubuğu, durum etiketi.
export const radius = { sm: 8, plate: 12, md: 16, lg: 24, xl: 28, full: 999 } as const;

export const shadows = {
  /** Cam kart: iOS'ta yumuşak bal gölgesi. Android'de yarı saydam zeminde gölge kirli göründüğü
   * için `elevation` yok; derinliği beyaz cam kenarı verir. */
  card: {
    shadowColor: '#432C00',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 0,
  },
  /** Bal düğme: altında sıcak bal gölgesi (iOS). */
  honey: {
    shadowColor: '#D99700',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 0,
  },
  /** Üstte yüzen öğeler: alt sayfa, kayıt bildirimi. */
  sheet: {
    shadowColor: '#211B11',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 12,
  },
  /** Yüzen öğeler: cam sekme çubuğu, yüzen düğme. */
  floating: {
    shadowColor: '#785000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 8,
  },
} as const;
