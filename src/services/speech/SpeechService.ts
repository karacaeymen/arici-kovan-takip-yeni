import { reportError } from '../../lib/observability/report';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

// Sesli not (konuşmayı yazıya çevirme). Ekrandan bağımsızdır; telefonun konuşma tanıma modülü
// (expo-speech-recognition) dışarıdan verilir, testlerde sahtesi kullanılır. Modül yoksa
// (Expo Go, web) `recognizer` `null` gelir ve özellik görünmez. Beklenen sonuçlar (izin yok,
// konuşma duyulmadı, internet yok) hata fırlatmaz, sonuç olarak döner: bunlar Sentry'ye gitmez.

export type DictationIssue =
  'permission_denied' | 'unavailable' | 'no_speech' | 'network' | 'failed';

/**
 * - `idle`: dinlemiyor.
 * - `starting`: izin soruluyor / tanıma başlatılıyor.
 * - `listening`: konuşma dinleniyor; söylenenler canlı olarak alana yazılır.
 */
export type DictationStatus = 'idle' | 'starting' | 'listening';

export interface DictationSnapshot {
  status: DictationStatus;
  /** Son denemenin sorunu; yeni deneme başlayınca temizlenir. */
  issue: DictationIssue | null;
}

interface PermissionResponse {
  granted: boolean;
  canAskAgain: boolean;
}

export interface RecognizerEvents {
  result: { isFinal: boolean; results: { transcript: string }[] };
  error: { error: string };
  end: null;
}

export interface RecognizerStartOptions {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  addsPunctuation: boolean;
}

/** expo-speech-recognition modülünün kullanılan kısmı. */
export interface SpeechRecognizer {
  isRecognitionAvailable(): boolean;
  getPermissionsAsync(): Promise<PermissionResponse>;
  requestPermissionsAsync(): Promise<PermissionResponse>;
  start(options: RecognizerStartOptions): void;
  stop(): void;
  abort(): void;
  addListener<K extends keyof RecognizerEvents>(
    event: K,
    listener: (event: RecognizerEvents[K]) => void,
  ): { remove(): void };
}

export interface SpeechServiceDeps {
  /** Telefonda konuşma tanıma modülü yoksa `null`. */
  recognizer: SpeechRecognizer | null;
  /** Tanıma dili; varsayılan Türkçe. */
  lang?: string;
}

/** Alanın şu anki metnini okuyup yazan taraf (form hook'u). */
export interface DictationTarget {
  getText(): string;
  setText(text: string): void;
  maxLength: number;
}

export const DICTATION_LANG = 'tr-TR';

// Hata kodu → kullanıcıya gösterilecek sorun. `aborted` (kullanıcı vazgeçti) sorun değildir.
const ISSUE_BY_ERROR: Record<string, DictationIssue | null> = {
  aborted: null,
  'not-allowed': 'permission_denied',
  'service-not-allowed': 'unavailable',
  'language-not-supported': 'unavailable',
  'no-speech': 'no_speech',
  'speech-timeout': 'no_speech',
  network: 'network',
};

/**
 * Söylenen metni alandaki metnin sonuna ekler. Alan boşsa ya da cümle bitmişse ilk harf büyük
 * yazılır (Türkçe kurallarıyla: "i" → "İ"). Sonuç alanın sınırını aşmaz.
 */
export function appendDictation(base: string, transcript: string, maxLength: number): string {
  const spoken = transcript.trim();
  if (spoken === '') return base;
  const head = base.trimEnd();
  const sentenceStart = head === '' || /[.!?]$/.test(head);
  const text = sentenceStart
    ? spoken.charAt(0).toLocaleUpperCase('tr-TR') + spoken.slice(1)
    : spoken;
  return (head === '' ? text : `${head} ${text}`).slice(0, maxLength);
}

const IDLE: DictationSnapshot = { status: 'idle', issue: null };

export function createSpeechService(deps: SpeechServiceDeps) {
  const { recognizer } = deps;
  const lang = deps.lang ?? DICTATION_LANG;

  function isAvailable(): boolean {
    if (!recognizer) return false;
    try {
      return recognizer.isRecognitionAvailable();
    } catch {
      return false;
    }
  }

  async function ensurePermission(rec: SpeechRecognizer): Promise<boolean> {
    let permission = await rec.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) {
      permission = await rec.requestPermissionsAsync();
    }
    return permission.granted;
  }

  /**
   * Bir not alanı için dikte denetleyicisi. Aynı anda tek alan dinlenir: telefonun tanıyıcısı
   * tektir. `toggle` dinlemeyi başlatır ya da bitirir; `cancel` ekran kapanırken çağrılır.
   * Alan (`DictationTarget`) her `toggle`'da verilir: metnin en güncel hali başlarken okunur.
   */
  function createDictation() {
    let snapshot = IDLE;
    let subscriptions: { remove(): void }[] = [];
    let base = '';
    const listeners = new Set<() => void>();

    const set = (next: DictationSnapshot) => {
      snapshot = next;
      listeners.forEach((listener) => listener());
    };
    const unsubscribeAll = () => {
      subscriptions.forEach((s) => s.remove());
      subscriptions = [];
    };

    async function start(target: DictationTarget) {
      if (!recognizer || !isAvailable()) {
        set({ status: 'idle', issue: 'unavailable' });
        return;
      }
      set({ status: 'starting', issue: null });
      if (!(await ensurePermission(recognizer))) {
        set({ status: 'idle', issue: 'permission_denied' });
        return;
      }
      // İzin beklenirken ekran kapandıysa (`cancel`) başlatılmaz.
      if (snapshot.status !== 'starting') return;
      base = target.getText();
      let issue: DictationIssue | null = null;
      unsubscribeAll();
      subscriptions = [
        recognizer.addListener('result', (event) => {
          const transcript = event.results[0]?.transcript ?? '';
          target.setText(appendDictation(base, transcript, target.maxLength));
        }),
        recognizer.addListener('error', (event) => {
          issue = event.error in ISSUE_BY_ERROR ? (ISSUE_BY_ERROR[event.error] ?? null) : 'failed';
        }),
        recognizer.addListener('end', () => {
          unsubscribeAll();
          set({ status: 'idle', issue });
        }),
      ];
      set({ status: 'listening', issue: null });
      recognizer.start({ lang, interimResults: true, continuous: false, addsPunctuation: true });
    }

    return withServiceErrors(
      {
        getSnapshot: (): DictationSnapshot => snapshot,

        subscribe(listener: () => void): () => void {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },

        /** Dinlemiyorsa başlatır; dinliyorsa bitirir (söylenenler alanda kalır). */
        async toggle(target: DictationTarget): Promise<void> {
          if (snapshot.status === 'listening') {
            recognizer?.stop();
            return;
          }
          if (snapshot.status !== 'idle') return;
          try {
            await start(target);
          } catch (error) {
            // Beklenmeyen hata (modül çöktü): bildirilir, alan "olmadı" der; form çalışmaya devam eder.
            reportError(error, { layer: 'service', feature: 'speech', operation: 'toggle' });
            unsubscribeAll();
            set({ status: 'idle', issue: 'failed' });
          }
        },

        /** Dinlemeyi sessizce keser (ekran kapanırken). */
        cancel(): void {
          if (snapshot.status === 'idle') return;
          unsubscribeAll();
          recognizer?.abort();
          set(IDLE);
        },
      },
      { feature: 'speech' },
    );
  }

  return withServiceErrors({ isAvailable, createDictation }, { feature: 'speech' });
}

export type SpeechService = ReturnType<typeof createSpeechService>;
export type Dictation = ReturnType<SpeechService['createDictation']>;
