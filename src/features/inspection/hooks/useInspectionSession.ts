import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { getInspectionSessionService, type GoToResult } from '../services';
import { useInspectionForm } from './useInspectionForm';

// Toplu denetim (TODO.md T3.2): oturum durumu servisteki store'dan okunur (`useSyncExternalStore`);
// bu hook yalnızca ekrana bağlar. Kovanın formu `useInspectionForm`'dur, kayıt oturuma işlenir.

export type SessionNotice = 'no_hives' | Exclude<GoToResult, { ok: true }>['error'];

function useActiveSession() {
  const service = getInspectionSessionService();
  const session = useSyncExternalStore(service.subscribe, service.getActive);
  return { service, session };
}

/**
 * `apiaryId`: oturumu açar ya da sürdürür. `hiveId`: QR ile okunan kovana geçer.
 */
export function useInspectionSession(params: { apiaryId?: string; hiveId?: string }) {
  const { service, session } = useActiveSession();
  const [notice, setNotice] = useState<SessionNotice | null>(null);
  const [started, setStarted] = useState(false);

  // Rota parametreleri (arılık, QR ile okunan kovan) oturuma bir kez uygulanır; sonucun uyarısı
  // ekranda gösterilir. Komutlar store'u değiştirdiği için render'da değil effect'te çalışır.
  useEffect(() => {
    let result: SessionNotice | null = null;
    if (params.apiaryId) {
      const started = service.start(params.apiaryId);
      if (!started.ok) result = started.error;
    }
    if (params.hiveId) {
      const moved = service.goTo(params.hiveId);
      if (!moved.ok) result = moved.error;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dış store'a komut sonucu
    setNotice(result);
    setStarted(true);
  }, [service, params.apiaryId, params.hiveId]);

  const form = useInspectionForm(session?.currentHiveId ?? '', {
    sessionId: session?.id,
    onSaved: (inspection) => service.recordInspection(inspection.hiveId, inspection.id),
  });

  const progress = session ? service.progress(session) : null;
  const currentResult = session ? (session.results[session.currentHiveId] ?? null) : null;

  return {
    ready: started,
    session,
    progress,
    /** Şu anki kovan daha önce denetlendi ya da atlandıysa sonucu. */
    currentResult,
    allDone: progress !== null && progress.done === progress.total,
    notice,
    dismissNotice: () => setNotice(null),
    form,
    next: service.next,
    previous: service.previous,
    skip: service.skip,
    finish: service.finish,
  };
}

/** Oturum özeti: kovanlar sırasıyla ve sonuçlarıyla. */
export function useInspectionSessionSummary() {
  const { service, session } = useActiveSession();
  const rows = useMemo(() => (session ? service.summary(session) : []), [service, session]);
  return {
    session,
    rows,
    progress: session ? service.progress(session) : null,
    close: service.close,
  };
}

export type InspectionSessionView = ReturnType<typeof useInspectionSession>;
export type InspectionSessionSummaryView = ReturnType<typeof useInspectionSessionSummary>;
