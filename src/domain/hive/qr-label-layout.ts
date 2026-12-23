// Kovan QR etiketlerinin A4 sayfa düzenleri (TODO.md T2.7). Saf veri ve sayfalama.
// - `large`: sayfada 2 × 4 = 8 büyük etiket; uzaktan okunur numara, kovanın ön yüzü için.
// - `small`: sayfada 3 × 7 = 21 küçük etiket; yaygın 63,5 × 38,1 mm hazır etiket kâğıtlarına uyar.

export type QrLabelLayoutId = 'large' | 'small';

export interface QrLabelLayout {
  id: QrLabelLayoutId;
  columns: number;
  rows: number;
  /** Etiketin mm cinsinden ölçüsü (sayfa kenar boşlukları düşülmüş). */
  widthMm: number;
  heightMm: number;
  /** QR karesinin kenarı, mm. */
  qrMm: number;
}

export const QR_LABEL_LAYOUTS: Record<QrLabelLayoutId, QrLabelLayout> = {
  large: { id: 'large', columns: 2, rows: 4, widthMm: 99, heightMm: 67.7, qrMm: 52 },
  small: { id: 'small', columns: 3, rows: 7, widthMm: 63.5, heightMm: 38.1, qrMm: 30 },
};

export const QR_LABEL_LAYOUT_IDS: readonly QrLabelLayoutId[] = ['large', 'small'];

/** Sayfa başına etiket sayısı. */
export const labelsPerPage = (layout: QrLabelLayout) => layout.columns * layout.rows;

/** Etiketleri sayfalara böler; boş liste için boş sonuç. */
export function paginateLabels<T>(labels: readonly T[], layout: QrLabelLayout): T[][] {
  const size = labelsPerPage(layout);
  const pages: T[][] = [];
  for (let i = 0; i < labels.length; i += size) pages.push(labels.slice(i, i + size));
  return pages;
}
