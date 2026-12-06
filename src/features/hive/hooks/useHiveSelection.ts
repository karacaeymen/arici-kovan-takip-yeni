import { useCallback, useMemo, useState } from 'react';

import type { HiveStatus } from '../../../domain/entities/hive';
import { getHiveService } from '../services';

// Kovan listesinde toplu seçim (TODO.md T2.4). Seçim yalnızca listede görünen kovanları kapsar:
// filtre değişince görünmeyen kovanlar seçili sayılmaz ve toplu işleme girmez.

export function useHiveSelection(visibleIds: readonly string[]) {
  const service = getHiveService();
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [sheetVisible, setSheetVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  const selectedIds = useMemo(
    () => visibleIds.filter((id) => picked.has(id)),
    [visibleIds, picked],
  );

  const toggle = useCallback((id: string) => {
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  /** Seçim modunu açar; bir kovanla açılırsa (basılı tutma) o kovan seçili gelir. */
  const start = useCallback((id?: string) => {
    setSelecting(true);
    setFailed(false);
    setPicked(id === undefined ? new Set() : new Set([id]));
  }, []);

  const cancel = useCallback(() => {
    setSelecting(false);
    setSheetVisible(false);
    setPicked(new Set());
  }, []);

  /** Seçilenlerin durumunu değiştirir; başarılıysa seçim kapanır. */
  const applyStatus = (status: HiveStatus) => {
    setSheetVisible(false);
    try {
      service.setStatus(selectedIds, status);
      cancel();
    } catch {
      setFailed(true);
    }
  };

  return {
    selecting,
    selectedIds,
    /** Seçili mi? (kart başına; `Set` üstünden hızlı) */
    isSelected: (id: string) => picked.has(id),
    failed,
    sheetVisible,
    start,
    toggle,
    cancel,
    selectAll: () => setPicked(new Set(visibleIds)),
    openStatusSheet: () => setSheetVisible(true),
    closeStatusSheet: () => setSheetVisible(false),
    applyStatus,
  };
}

export type HiveSelectionView = ReturnType<typeof useHiveSelection>;
