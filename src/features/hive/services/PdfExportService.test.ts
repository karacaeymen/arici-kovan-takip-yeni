import { QR_LABEL_LAYOUTS } from '../../../domain/hive/qr-label-layout';
import { IDS } from '../../../test-utils/domain-fixtures';

import { buildLabelHtml, createPdfExportService, type QrLabel } from './PdfExportService';

const TEXTS = { number: 'No. {{number}}', title: 'Kovan etiketleri' };
const label = (number: number, caption: string | null = 'Yayla'): QrLabel => ({
  hiveId: IDS.hive,
  number,
  caption,
});

function setup() {
  const deps = {
    qrSvg: jest.fn(async (text: string) => `<svg data-text="${text}"></svg>`),
    printToPdf: jest.fn(async () => 'file:///etiket.pdf'),
    share: jest.fn(async () => undefined),
  };
  return { deps, service: createPdfExportService(deps) };
}

describe('buildLabelHtml', () => {
  it('etiketleri düzenin sütun ve ölçüleriyle sayfalara dizer', () => {
    const items = Array.from({ length: 9 }, (_, i) => ({ label: label(i + 1), svg: '<svg/>' }));
    const html = buildLabelHtml(items, QR_LABEL_LAYOUTS.large, TEXTS);

    expect(html.match(/class="page"/g)).toHaveLength(2);
    expect(html.match(/class="label"/g)).toHaveLength(9);
    expect(html).toContain('repeat(2, 99mm)');
    expect(html).toContain('No. 9');
    expect(html).toContain('<title>Kovan etiketleri</title>');
  });

  it('arılık adındaki HTML karakterlerini kaçırır; açıklama yoksa yazmaz', () => {
    const html = buildLabelHtml(
      [
        { label: label(1, '<Ali & Veli>'), svg: '<svg/>' },
        { label: label(2, null), svg: '<svg/>' },
      ],
      QR_LABEL_LAYOUTS.small,
      TEXTS,
    );
    expect(html).toContain('&lt;Ali &amp; Veli&gt;');
    expect(html.match(/class="cap"/g)).toHaveLength(1);
  });
});

describe('PdfExportService', () => {
  it('her kovanın deep link’ini QR’a çevirir, PDF’i üretir ve paylaşır', async () => {
    const { deps, service } = setup();

    const uri = await service.exportLabels([label(1), label(2)], 'small', TEXTS);

    expect(uri).toBe('file:///etiket.pdf');
    expect(deps.qrSvg).toHaveBeenCalledWith(`aricikovantakip://hive/${IDS.hive}`);
    expect(deps.printToPdf).toHaveBeenCalledWith(expect.stringContaining('No. 2'));
    expect(deps.share).toHaveBeenCalledWith('file:///etiket.pdf', 'Kovan etiketleri');
  });

  it('etiket yoksa ya da yazdırma başarısızsa hata verir ve paylaşmaz', async () => {
    const { deps, service } = setup();
    await expect(service.exportLabels([], 'large', TEXTS)).rejects.toThrow();
    deps.printToPdf.mockRejectedValueOnce(new Error('yazdırılamadı'));
    await expect(service.exportLabels([label(1)], 'large', TEXTS)).rejects.toThrow();
    expect(deps.share).not.toHaveBeenCalled();
  });

  it('sayfa sayısını düzene göre hesaplar', () => {
    const { service } = setup();
    expect(service.pageCount(9, 'large')).toBe(2);
    expect(service.pageCount(21, 'small')).toBe(1);
    expect(service.pageCount(0, 'small')).toBe(0);
  });

  it('önizleme için tek kovanın QR’ını verir', async () => {
    const { service } = setup();
    await expect(service.previewSvg(IDS.hive)).resolves.toContain(IDS.hive);
  });
});
