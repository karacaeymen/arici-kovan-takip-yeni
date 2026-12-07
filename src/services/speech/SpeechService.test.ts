import { setErrorReporter } from '../../lib/observability/report';
import {
  appendDictation,
  createSpeechService,
  type RecognizerEvents,
  type SpeechRecognizer,
} from './SpeechService';

type Listener = (event: never) => void;

function fakeRecognizer(overrides: Partial<SpeechRecognizer> = {}) {
  const listeners = new Map<string, Set<Listener>>();
  const recognizer = {
    isRecognitionAvailable: jest.fn(() => true),
    getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
    requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
    addListener: jest.fn((event: string, listener: Listener) => {
      const set = listeners.get(event) ?? new Set();
      set.add(listener);
      listeners.set(event, set);
      return { remove: () => set.delete(listener) };
    }),
    ...overrides,
  };
  const emit = <K extends keyof RecognizerEvents>(event: K, payload: RecognizerEvents[K]) =>
    listeners.get(event)?.forEach((listener) => listener(payload as never));
  const count = () => [...listeners.values()].reduce((sum, set) => sum + set.size, 0);
  return { recognizer: recognizer as unknown as SpeechRecognizer & typeof recognizer, emit, count };
}

function field(initial = '') {
  const state = { text: initial };
  return {
    state,
    target: { getText: () => state.text, setText: (t: string) => (state.text = t), maxLength: 50 },
  };
}

const result = (transcript: string, isFinal = false) => ({ isFinal, results: [{ transcript }] });

describe('appendDictation', () => {
  it('boş alana büyük harfle başlar (Türkçe i → İ)', () => {
    expect(appendDictation('', 'iki çerçeve bal', 100)).toBe('İki çerçeve bal');
  });

  it('var olan metnin sonuna boşlukla ekler', () => {
    expect(appendDictation('Sakin koloni', 'yumurta var', 100)).toBe('Sakin koloni yumurta var');
  });

  it('cümle bittiyse yeni cümleyi büyük harfle başlatır', () => {
    expect(appendDictation('Sakin koloni. ', 'ana görüldü', 100)).toBe('Sakin koloni. Ana görüldü');
  });

  it('boş konuşma metni değiştirmez', () => {
    expect(appendDictation('Not', '   ', 100)).toBe('Not');
  });

  it('alanın sınırını aşmaz', () => {
    expect(appendDictation('abc', 'defgh', 6)).toBe('abc de');
  });
});

describe('SpeechService', () => {
  afterEach(() => setErrorReporter(undefined));

  it('modül yoksa kullanılamaz', async () => {
    const service = createSpeechService({ recognizer: null });
    expect(service.isAvailable()).toBe(false);

    const dictation = service.createDictation();
    const { target } = field();
    await dictation.toggle(target);
    expect(dictation.getSnapshot()).toEqual({ status: 'idle', issue: 'unavailable' });
  });

  it('modül tanıma yapamıyorsa ya da hata verirse kullanılamaz', () => {
    const off = fakeRecognizer({ isRecognitionAvailable: () => false });
    expect(createSpeechService({ recognizer: off.recognizer }).isAvailable()).toBe(false);

    const broken = fakeRecognizer({
      isRecognitionAvailable: () => {
        throw new Error('yok');
      },
    });
    expect(createSpeechService({ recognizer: broken.recognizer }).isAvailable()).toBe(false);
  });

  it('Türkçe dinler, söyleneni canlı olarak alana ekler ve bitince boşa döner', async () => {
    const { recognizer, emit, count } = fakeRecognizer();
    const { state, target } = field('Sakin koloni');
    const dictation = createSpeechService({ recognizer }).createDictation();
    const changes = jest.fn();
    dictation.subscribe(changes);

    await dictation.toggle(target);
    expect(recognizer.start).toHaveBeenCalledWith(
      expect.objectContaining({ lang: 'tr-TR', interimResults: true }),
    );
    expect(dictation.getSnapshot()).toEqual({ status: 'listening', issue: null });

    emit('result', result('ana'));
    expect(state.text).toBe('Sakin koloni ana');
    emit('result', result('ana görüldü', true));
    expect(state.text).toBe('Sakin koloni ana görüldü');

    emit('end', null);
    expect(dictation.getSnapshot()).toEqual({ status: 'idle', issue: null });
    expect(count()).toBe(0);
    expect(changes).toHaveBeenCalled();
  });

  it('dinlerken tekrar basılınca durdurur', async () => {
    const { recognizer } = fakeRecognizer();
    const dictation = createSpeechService({ recognizer }).createDictation();
    const { target } = field();

    await dictation.toggle(target);
    await dictation.toggle(target);
    expect(recognizer.stop).toHaveBeenCalledTimes(1);
    expect(recognizer.start).toHaveBeenCalledTimes(1);
  });

  it('izin yoksa sorar; reddedilirse dinlemez', async () => {
    const { recognizer } = fakeRecognizer({
      getPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })),
      requestPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: false })),
    });
    const dictation = createSpeechService({ recognizer }).createDictation();
    const { target } = field();

    await dictation.toggle(target);
    expect(recognizer.requestPermissionsAsync).toHaveBeenCalled();
    expect(recognizer.start).not.toHaveBeenCalled();
    expect(dictation.getSnapshot()).toEqual({ status: 'idle', issue: 'permission_denied' });
  });

  it('izin kalıcı reddedildiyse tekrar sormaz', async () => {
    const { recognizer } = fakeRecognizer({
      getPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: false })),
    });
    const dictation = createSpeechService({ recognizer }).createDictation();
    const { target } = field();

    await dictation.toggle(target);
    expect(recognizer.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(dictation.getSnapshot().issue).toBe('permission_denied');
  });

  it.each([
    ['no-speech', 'no_speech'],
    ['network', 'network'],
    ['not-allowed', 'permission_denied'],
    ['language-not-supported', 'unavailable'],
    ['audio-capture', 'failed'],
    ['aborted', null],
  ])('"%s" hatası "%s" olarak görünür', async (code, issue) => {
    const { recognizer, emit } = fakeRecognizer();
    const dictation = createSpeechService({ recognizer }).createDictation();
    const { target } = field();

    await dictation.toggle(target);
    emit('error', { error: code });
    emit('end', null);
    expect(dictation.getSnapshot()).toEqual({ status: 'idle', issue });
  });

  it('cancel dinlemeyi keser ve olayları bırakır', async () => {
    const { recognizer, emit, count } = fakeRecognizer();
    const { state, target } = field();
    const dictation = createSpeechService({ recognizer }).createDictation();

    dictation.cancel();
    expect(recognizer.abort).not.toHaveBeenCalled();

    await dictation.toggle(target);
    dictation.cancel();
    expect(recognizer.abort).toHaveBeenCalled();
    expect(count()).toBe(0);
    emit('result', result('geç gelen'));
    expect(state.text).toBe('');
    expect(dictation.getSnapshot()).toEqual({ status: 'idle', issue: null });
  });

  it('izin beklenirken iptal edilirse başlatmaz', async () => {
    let grant: (value: { granted: boolean; canAskAgain: boolean }) => void = () => {};
    const { recognizer } = fakeRecognizer({
      getPermissionsAsync: jest.fn(() => new Promise((resolve) => (grant = resolve))),
    });
    const dictation = createSpeechService({ recognizer }).createDictation();
    const { target } = field();

    const pending = dictation.toggle(target);
    expect(dictation.getSnapshot().status).toBe('starting');
    await dictation.toggle(target); // başlarken basılan ikinci dokunuş yok sayılır
    dictation.cancel();
    grant({ granted: true, canAskAgain: true });
    await pending;
    expect(recognizer.start).not.toHaveBeenCalled();
    expect(dictation.getSnapshot()).toEqual({ status: 'idle', issue: null });
  });

  it('beklenmeyen hatayı bildirir ve "olmadı" der', async () => {
    const reporter = jest.fn();
    setErrorReporter(reporter);
    const { recognizer, count } = fakeRecognizer({
      start: jest.fn(() => {
        throw new Error('çöktü');
      }),
    });
    const dictation = createSpeechService({ recognizer }).createDictation();
    const { target } = field();

    await dictation.toggle(target);
    expect(dictation.getSnapshot()).toEqual({ status: 'idle', issue: 'failed' });
    expect(count()).toBe(0);
    expect(reporter).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ feature: 'speech', operation: 'toggle' }),
    );
  });

  it('aboneliği kaldırınca haber vermez', async () => {
    const { recognizer } = fakeRecognizer();
    const dictation = createSpeechService({ recognizer }).createDictation();
    const { target } = field();
    const changes = jest.fn();
    const unsubscribe = dictation.subscribe(changes);
    unsubscribe();

    await dictation.toggle(target);
    expect(changes).not.toHaveBeenCalled();
  });
});
