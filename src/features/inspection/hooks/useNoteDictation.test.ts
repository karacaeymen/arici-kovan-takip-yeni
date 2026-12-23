import { act, renderHook } from '@testing-library/react-native';

import { createSpeechService, type SpeechRecognizer } from '@/services/speech/SpeechService';

import { useNoteDictation } from './useNoteDictation';

type Listener = (event: unknown) => void;
const listeners = new Map<string, Listener>();
const recognizer = {
  isRecognitionAvailable: () => true,
  getPermissionsAsync: async () => ({ granted: true, canAskAgain: true }),
  requestPermissionsAsync: async () => ({ granted: true, canAskAgain: true }),
  start: jest.fn(),
  stop: jest.fn(),
  abort: jest.fn(),
  addListener: (event: string, listener: Listener) => {
    listeners.set(event, listener);
    return { remove: () => listeners.delete(event) };
  },
} as unknown as SpeechRecognizer;

let mockService = createSpeechService({ recognizer });
jest.mock('@/services/speech', () => ({ getSpeechService: () => mockService }));

describe('useNoteDictation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockService = createSpeechService({ recognizer });
  });

  it('söyleneni notun sonuna ekler ve dinleme durumunu verir', async () => {
    const setNotes = jest.fn();
    const { result } = await renderHook(() => useNoteDictation('Sakin koloni', setNotes));
    expect(result.current).toMatchObject({ available: true, status: 'idle', issue: null });

    await act(async () => result.current.toggle());
    expect(result.current.status).toBe('listening');

    await act(async () =>
      listeners.get('result')?.({ isFinal: true, results: [{ transcript: 'ana görüldü' }] }),
    );
    expect(setNotes).toHaveBeenCalledWith('Sakin koloni ana görüldü');

    await act(async () => listeners.get('end')?.(null));
    expect(result.current.status).toBe('idle');
  });

  it('ekran kapanınca dinlemeyi keser', async () => {
    const { result, unmount } = await renderHook(() => useNoteDictation('', jest.fn()));
    await act(async () => result.current.toggle());

    await unmount();
    expect(recognizer.abort).toHaveBeenCalled();
  });

  it('telefonda sesle yazma yoksa kullanılamaz der', async () => {
    mockService = createSpeechService({ recognizer: null });
    const { result } = await renderHook(() => useNoteDictation('', jest.fn()));
    expect(result.current.available).toBe(false);
  });
});
