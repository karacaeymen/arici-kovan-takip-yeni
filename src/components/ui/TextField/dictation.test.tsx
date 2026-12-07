import { createDictationView } from '@/test-utils/dictation-mock';

import { dictationFieldProps } from './dictation';

describe('dictationFieldProps', () => {
  it('sesle yazma yoksa yalnızca açıklamayı verir', () => {
    expect(dictationFieldProps(undefined, 'İsteğe bağlı')).toEqual({ hint: 'İsteğe bağlı' });
    expect(dictationFieldProps(createDictationView(), 'İsteğe bağlı')).toEqual({
      hint: 'İsteğe bağlı',
    });
  });

  it('beklerken mikrofonu ve normal açıklamayı verir', () => {
    const dictation = createDictationView({ available: true });
    const props = dictationFieldProps(dictation, 'İsteğe bağlı');

    expect(props.hint).toBe('İsteğe bağlı');
    expect(props.action).toMatchObject({ icon: 'microphone', label: 'Sesle yaz', active: false });
    props.action?.onPress();
    expect(dictation.toggle).toHaveBeenCalled();
  });

  it('dinlerken durdur düğmesini ve "Dinliyorum" açıklamasını verir', () => {
    const props = dictationFieldProps(
      createDictationView({ available: true, status: 'listening' }),
    );

    expect(props.action).toMatchObject({ icon: 'stop', label: 'Dinlemeyi bitir', active: true });
    expect(props.hint).toMatch(/^Dinliyorum/);
  });

  it('sorun varsa açıklama yerine sorunu söyler', () => {
    const props = dictationFieldProps(
      createDictationView({ available: true, issue: 'permission_denied' }),
      'İsteğe bağlı',
    );
    expect(props.hint).toBe('Mikrofon izni yok. Telefon ayarlarından izin verebilirsin.');
  });
});
