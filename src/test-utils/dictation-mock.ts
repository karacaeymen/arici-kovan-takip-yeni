import type { FieldDictation } from '../components/ui/TextField/dictation';

// Form hook'larının `dictation` alanının sahtesi. Varsayılan: telefonda sesle yazma yok
// (mikrofon gösterilmez), böylece eski ekran testleri değişmez.
export function createDictationView(overrides: Partial<FieldDictation> = {}): FieldDictation {
  return { available: false, status: 'idle', issue: null, toggle: jest.fn(), ...overrides };
}
