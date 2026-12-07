// Köşe (TODO.md T0.8; tasarım v2, docs/tasarim/MOBILE-DESIGN.md).
// 8 küçük iç öğe · 16 bütün kontroller (düğme, giriş, çip, satır) · 24 kart ve alt sayfa ·
// tam yuvarlak yalnızca kraliçe diski, durum etiketi ve anahtar.
export const radius = { sm: 8, md: 16, lg: 24, full: 999 } as const;

export const shadows = {
  /** Kartlarda ve satırlarda çok hafif gölge (tasarımdaki `shadow-sm`). */
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  /** Üstte yüzen öğeler: alt sayfa, kayıt bildirimi. */
  sheet: {
    shadowColor: '#211B11',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 12,
  },
} as const;
