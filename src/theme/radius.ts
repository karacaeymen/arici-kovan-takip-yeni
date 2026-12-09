// Köşe (tasarım v3 "Zeytinlik"; docs/tasarim/MOBILE-DESIGN.md).
// 8 küçük iç öğe · 12 plaka · 14 bütün kontroller (düğme, giriş, çip, satır) · 16 kart ve alt
// sayfa · tam yuvarlak yalnızca kraliçe diski, durum etiketi ve anahtar.
export const radius = { sm: 8, plate: 12, md: 14, lg: 16, full: 999 } as const;

export const shadows = {
  /** Kartlarda gölge yok (v3): derinliği ince kenar verir. Ad, eski kullanımlar bozulmasın diye duruyor. */
  card: {
    shadowOpacity: 0,
    elevation: 0,
  },
  /** Üstte yüzen öğeler: alt sayfa, kayıt bildirimi. */
  sheet: {
    shadowColor: '#1E231C',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 12,
  },
} as const;
