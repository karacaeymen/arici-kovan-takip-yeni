import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { NOTES_MAX_LENGTH } from '../../../domain/shared/text';
import { getSpeechService } from '../../../services/speech';

/**
 * Not alanına sesle yazma. Söylenenler canlı olarak notun sonuna eklenir; ekran kapanınca dinleme
 * kesilir. Telefonda konuşma tanıma yoksa `available: false` döner ve mikrofon gösterilmez.
 * (Aynı hook arılık, kovan, kraliçe, denetim ve ilaçlama formlarında var: hook'lar başka feature'dan import edemez.)
 */
export function useNoteDictation(notes: string, setNotes: (notes: string) => void) {
  const service = getSpeechService();
  const latest = useRef({ notes, setNotes });
  useEffect(() => {
    latest.current = { notes, setNotes };
  });
  const [available] = useState(() => service.isAvailable());
  const [dictation] = useState(() => service.createDictation());
  const { status, issue } = useSyncExternalStore(dictation.subscribe, dictation.getSnapshot);
  useEffect(() => () => dictation.cancel(), [dictation]);

  const toggle = (): void => {
    void dictation.toggle({
      getText: () => latest.current.notes,
      setText: (text) => latest.current.setNotes(text),
      maxLength: NOTES_MAX_LENGTH,
    });
  };
  return { available, status, issue, toggle };
}
