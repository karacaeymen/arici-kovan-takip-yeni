import {
  labelsPerPage,
  paginateLabels,
  QR_LABEL_LAYOUTS,
  type QrLabelLayout,
  type QrLabelLayoutId,
} from '../../../domain/hive/qr-label-layout';
import { hiveQrPayload } from '../../../domain/hive/qr-payload';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// Kovan QR etiketleri (TODO.md T2.7): etiketler HTML olarak çizilir, telefonun yazdırma motoruyla
// A4 PDF'e çevrilir ve paylaşım penceresiyle (yazıcı, WhatsApp, Drive…) gönderilir. Ekran yalnızca
// önizleme gösterir; PDF çizimi burada. Yazdırma, paylaşım ve QR üretimi dışarıdan verilir.

export interface QrLabel {
  hiveId: string;
  number: number;
  /** Etikette numaranın altında küçük yazılır (ör. arılık adı); yoksa `null`. */
  caption: string | null;
}

/** Etikette görünen sabit metinler (çeviriden; servis `i18n` bilmez). */
export interface QrLabelTexts {
  /** "No. {{number}}" gibi; `{{number}}` yerine numara yazılır. */
  number: string;
  /** PDF dosyasının başlığı. */
  title: string;
}

export interface PdfExportServiceDeps {
  /** QR içeriğinden `<svg>` metni üretir. */
  qrSvg: (text: string) => Promise<string>;
  /** HTML'i PDF dosyasına çevirir, dosyanın adresini döner. */
  printToPdf: (html: string) => Promise<string>;
  /** Dosyayı paylaşım penceresiyle açar. */
  share: (uri: string, title: string) => Promise<void>;
}

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

function labelHtml(label: QrLabel, svg: string, texts: QrLabelTexts) {
  const number = escapeHtml(texts.number.replace('{{number}}', String(label.number)));
  const caption = label.caption ? `<div class="cap">${escapeHtml(label.caption)}</div>` : '';
  return `<div class="label"><div class="qr">${svg}</div><div class="txt"><div class="no">${number}</div>${caption}</div></div>`;
}

/** Etiket sayfalarının HTML'i (A4, kenar boşluğu 5 mm, etiketler ızgara). */
export function buildLabelHtml(
  labels: readonly { label: QrLabel; svg: string }[],
  layout: QrLabelLayout,
  texts: QrLabelTexts,
): string {
  const numberPt = layout.id === 'large' ? 30 : 16;
  const pages = paginateLabels(labels, layout)
    .map(
      (page) =>
        `<section class="page">${page.map((item) => labelHtml(item.label, item.svg, texts)).join('')}</section>`,
    )
    .join('');
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${escapeHtml(texts.title)}</title><style>
@page { size: A4; margin: 5mm; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif; color: #000; }
.page { display: grid; grid-template-columns: repeat(${layout.columns}, ${layout.widthMm}mm); grid-auto-rows: ${layout.heightMm}mm; justify-content: center; page-break-after: always; }
.page:last-child { page-break-after: auto; }
.label { display: flex; align-items: center; gap: 3mm; padding: 3mm; border: 0.2mm dashed #999; overflow: hidden; }
.qr { width: ${layout.qrMm}mm; height: ${layout.qrMm}mm; flex: none; }
.qr svg { width: 100%; height: 100%; display: block; }
.txt { min-width: 0; }
.no { font-size: ${numberPt}pt; font-weight: 800; white-space: nowrap; }
.cap { font-size: ${layout.id === 'large' ? 12 : 8}pt; margin-top: 1mm; overflow-wrap: anywhere; }
</style></head><body>${pages}</body></html>`;
}

export function createPdfExportService(deps: PdfExportServiceDeps) {
  return withServiceErrors(
    {
      /** Bu kadar etiketin seçilen düzende kaç A4 sayfa tutacağı. */
      pageCount(labelCount: number, layoutId: QrLabelLayoutId): number {
        return Math.ceil(labelCount / labelsPerPage(QR_LABEL_LAYOUTS[layoutId]));
      },

      /** Önizleme için tek kovanın QR'ı (`<svg>` metni). */
      async previewSvg(hiveId: string): Promise<string> {
        return deps.qrSvg(hiveQrPayload(hiveId));
      },

      /** Etiketlerin PDF'ini üretir ve paylaşım penceresini açar; PDF'in adresini döner. */
      async exportLabels(
        labels: readonly QrLabel[],
        layoutId: QrLabelLayoutId,
        texts: QrLabelTexts,
      ): Promise<string> {
        if (labels.length === 0) throw new Error('Etiket yok');
        const items = await Promise.all(
          labels.map(async (label) => ({
            label,
            svg: await deps.qrSvg(hiveQrPayload(label.hiveId)),
          })),
        );
        const uri = await deps.printToPdf(buildLabelHtml(items, QR_LABEL_LAYOUTS[layoutId], texts));
        await deps.share(uri, texts.title);
        return uri;
      },
    },
    { feature: 'hive' },
  );
}

export type PdfExportService = ReturnType<typeof createPdfExportService>;
