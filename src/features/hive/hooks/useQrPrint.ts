import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import type { Hive } from '../../../domain/entities/hive';
import { getAuthService } from '../../../services/auth';
import {
  getHiveService,
  getPdfExportService,
  type QrLabel,
  type QrLabelLayoutId,
  type QrLabelTexts,
} from '../services';

// QR etiket basma (TODO.md T2.7): Screen → hook → HiveService.watch*() (kovanlar) ve
// PdfExportService (önizleme ve PDF). Etiketler kovan numarasına göre sıralıdır; altta arılık adı.

export type QrPrintStatus = 'idle' | 'working' | 'failed';

export function useQrPrint(hiveIds: readonly string[]) {
  const hiveService = getHiveService();
  const pdf = getPdfExportService();
  const auth = getAuthService();
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const ownerId = user?.id ?? '';
  const businessQuery = useMemo(() => hiveService.watchBusinesses(ownerId), [hiveService, ownerId]);
  const businesses = useLiveQuery(businessQuery, [ownerId]);
  const businessId = businesses.data[0]?.id ?? '';
  const hiveQuery = useMemo(() => hiveService.watchHives(businessId), [hiveService, businessId]);
  const hiveRows = useLiveQuery(hiveQuery, [businessId]);
  const apiaryQuery = useMemo(
    () => hiveService.watchApiaries(businessId),
    [hiveService, businessId],
  );
  const apiaryRows = useLiveQuery(apiaryQuery, [businessId]);

  const [layout, setLayout] = useState<QrLabelLayoutId>('large');
  const [status, setStatus] = useState<QrPrintStatus>('idle');
  const [previewSvg, setPreviewSvg] = useState<string | null>(null);

  const key = hiveIds.join(',');
  const labels = useMemo<QrLabel[]>(() => {
    const wanted = new Set(key.split(','));
    const names = new Map((apiaryRows.data as Apiary[]).map((a) => [a.id, a.name]));
    return (hiveRows.data as Hive[])
      .filter((hive) => wanted.has(hive.id))
      .map((hive) => ({
        hiveId: hive.id,
        number: hive.number,
        caption: names.get(hive.apiaryId) ?? null,
      }));
  }, [hiveRows.data, apiaryRows.data, key]);

  const first = labels[0]?.hiveId ?? null;
  useEffect(() => {
    if (first === null) return;
    let active = true;
    pdf.previewSvg(first).then(
      (svg) => active && setPreviewSvg(svg),
      () => active && setPreviewSvg(null),
    );
    return () => {
      active = false;
    };
  }, [pdf, first]);

  /** PDF'i üretip paylaşım penceresini açar; başarılıysa `true`. */
  const exportPdf = async (texts: QrLabelTexts): Promise<boolean> => {
    setStatus('working');
    try {
      await pdf.exportLabels(labels, layout, texts);
      setStatus('idle');
      return true;
    } catch {
      setStatus('failed');
      return false;
    }
  };

  return {
    loaded:
      businesses.updatedAt !== undefined &&
      hiveRows.updatedAt !== undefined &&
      apiaryRows.updatedAt !== undefined,
    labels,
    /** Seçili düzende kaç A4 sayfa basılacağı. */
    pageCount: pdf.pageCount(labels.length, layout),
    layout,
    setLayout: (next: QrLabelLayoutId) => {
      setLayout(next);
      setStatus('idle');
    },
    previewSvg,
    status,
    exportPdf,
  };
}

export type QrPrintView = ReturnType<typeof useQrPrint>;
