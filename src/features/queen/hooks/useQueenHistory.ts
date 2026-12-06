import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';

import type { Hive } from '../../../domain/entities/hive';
import type { Queen, QueenEndReason } from '../../../domain/entities/queen';
import { getQueenService } from '../services';

// Kovanın kraliçe geçmişi (TODO.md T2.5). Canlıdır: başka cihazdan gelen değişiklik de görünür.
// Renk ve yaş servisteki saf hesaplardan gelir; ekran yalnızca gösterir.

export function useQueenHistory(hiveId: string) {
  const service = getQueenService();
  const hiveQuery = useMemo(() => service.watchHive(hiveId), [service, hiveId]);
  const historyQuery = useMemo(() => service.watchHistory(hiveId), [service, hiveId]);
  const hiveResult = useLiveQuery(hiveQuery, [hiveId]);
  const historyResult = useLiveQuery(historyQuery, [hiveId]);

  const summaries = useMemo(
    () => (historyResult.data as Queen[]).map((queen) => service.summarize(queen)),
    [historyResult.data, service],
  );
  // Liste en yeniden eskiye sıralı: açık kayıtların ilki şu anki kraliçedir.
  const current = summaries.find((summary) => summary.queen.endedOn === null) ?? null;
  const past = summaries.filter((summary) => summary !== current);

  const [endSheetVisible, setEndSheetVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  /** Kraliçeyi kapatır (öldü, oğul verdi…); kovan kraliçesiz kalır. */
  const endCurrent = (reason: QueenEndReason) => {
    try {
      service.endCurrent(hiveId, reason);
      setEndSheetVisible(false);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  return {
    loaded: hiveResult.updatedAt !== undefined && historyResult.updatedAt !== undefined,
    hive: (hiveResult.data[0] as Hive | undefined) ?? null,
    current,
    past,
    /** Bu yıl doğan kraliçelerin rengi. */
    thisYearColor: service.thisYearColor(),
    endSheetVisible,
    /** Kraliçeyi kapatma beklenmedik biçimde başarısız oldu. */
    failed,
    openEndSheet: () => {
      setFailed(false);
      setEndSheetVisible(true);
    },
    closeEndSheet: () => setEndSheetVisible(false),
    endCurrent,
  };
}

export type QueenHistoryView = ReturnType<typeof useQueenHistory>;
