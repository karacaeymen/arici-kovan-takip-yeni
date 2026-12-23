import { labelsPerPage, paginateLabels, QR_LABEL_LAYOUTS } from './qr-label-layout';

describe('qr-label-layout', () => {
  it('düzenler A4 (210 × 297 mm) sayfaya sığar', () => {
    for (const layout of Object.values(QR_LABEL_LAYOUTS)) {
      expect(layout.columns * layout.widthMm).toBeLessThanOrEqual(200);
      expect(layout.rows * layout.heightMm).toBeLessThanOrEqual(287);
      expect(layout.qrMm).toBeLessThan(Math.min(layout.widthMm, layout.heightMm));
    }
  });

  it('etiketleri sayfa başına düşen sayıya göre böler', () => {
    const layout = QR_LABEL_LAYOUTS.large;
    expect(labelsPerPage(layout)).toBe(8);
    const pages = paginateLabels(
      Array.from({ length: 17 }, (_, i) => i),
      layout,
    );
    expect(pages.map((page) => page.length)).toEqual([8, 8, 1]);
    expect(paginateLabels([], layout)).toEqual([]);
  });
});
