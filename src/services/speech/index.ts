import { requireOptionalNativeModule } from 'expo';

import { createSpeechService, type SpeechRecognizer, type SpeechService } from './SpeechService';

// Sesli not servisinin gerçek bağımlılıklarla kurulduğu yer. Konuşma tanıma yerel (native) bir
// modüldür: geliştirme derlemesinde (expo-dev-client / EAS) vardır, Expo Go'da ve web'de yoktur.
// `requireOptionalNativeModule` yoksa `null` döner; o zaman mikrofon düğmesi hiç gösterilmez.
// Not: 'expo-speech-recognition' paketinin kendisi burada import edilmez; paket yüklenirken
// modülü zorunlu ister ve Expo Go'da uygulama açılmaz.

let service: SpeechService | undefined;

export function getSpeechService(): SpeechService {
  service ??= createSpeechService({
    recognizer: requireOptionalNativeModule<SpeechRecognizer>('ExpoSpeechRecognition'),
  });
  return service;
}

export {
  appendDictation,
  DICTATION_LANG,
  type Dictation,
  type DictationIssue,
  type DictationSnapshot,
  type DictationStatus,
  type DictationTarget,
  type SpeechService,
} from './SpeechService';
