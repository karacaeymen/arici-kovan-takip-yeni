import { t } from '../../../i18n';
import type { TextFieldAction } from './FieldAction';

// Sesli not: form hook'unun verdiği dikte durumunu yazı alanının mikrofon düğmesine ve açıklama
// satırına çevirir. Bileşenler servis bilmediği için durum burada yapısal bir tiple tarif edilir;
// feature'ların `useNoteDictation` hook'u bu şekli döndürür.

export type FieldDictationIssue =
  'permission_denied' | 'unavailable' | 'no_speech' | 'network' | 'failed';

export interface FieldDictation {
  /** Telefonda konuşma tanıma yoksa (Expo Go, web) `false`: düğme gösterilmez. */
  available: boolean;
  status: 'idle' | 'starting' | 'listening';
  issue: FieldDictationIssue | null;
  toggle: () => void;
}

/** `TextField`'a verilecek `action` ve `hint`. Dikte yoksa yalnızca normal açıklama döner. */
export function dictationFieldProps(
  dictation: FieldDictation | undefined,
  hint?: string,
): { action?: TextFieldAction; hint?: string } {
  if (!dictation?.available) return { hint };
  const listening = dictation.status === 'listening';
  const action: TextFieldAction = {
    icon: listening ? 'stop' : 'microphone',
    label: t(listening ? 'dictation.stop' : 'dictation.start'),
    onPress: dictation.toggle,
    active: listening,
  };
  if (listening) return { action, hint: t('dictation.listening') };
  if (dictation.issue) return { action, hint: t(`dictation.issues.${dictation.issue}`) };
  return { action, hint };
}
