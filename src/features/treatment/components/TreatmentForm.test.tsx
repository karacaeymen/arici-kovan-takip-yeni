import { createDictationView } from '@/test-utils/dictation-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { TreatmentForm, type TreatmentFormProps } from './TreatmentForm';

const props = (overrides: Partial<TreatmentFormProps> = {}): TreatmentFormProps => ({
  values: { startedOn: '23.12.2026', endedOn: '', dose: '', withdrawalDays: '', notes: '' },
  errors: {},
  preview: null,
  onChange: jest.fn(),
  onNotesChange: jest.fn(),
  dictation: createDictationView(),
  ...overrides,
});

describe('TreatmentForm', () => {
  it('alanlardaki değişiklikleri iletir', async () => {
    const p = props();
    await renderWithProviders(<TreatmentForm {...p} />);

    await fireEvent.changeText(screen.getByLabelText('Başlangıç'), '20.12.2026');
    expect(p.onChange).toHaveBeenCalledWith({ startedOn: '20.12.2026' });
    await fireEvent.changeText(screen.getByLabelText('Bitiş (isteğe bağlı)'), '22.12.2026');
    expect(p.onChange).toHaveBeenCalledWith({ endedOn: '22.12.2026' });
    await fireEvent.changeText(screen.getByLabelText('Doz (isteğe bağlı)'), '2 şerit');
    expect(p.onChange).toHaveBeenCalledWith({ dose: '2 şerit' });
    await fireEvent.changeText(screen.getByLabelText('Arınma süresi (gün)'), '14');
    expect(p.onChange).toHaveBeenCalledWith({ withdrawalDays: '14' });
    await fireEvent.changeText(screen.getByLabelText('Notlar'), 'sonbahar');
    expect(p.onNotesChange).toHaveBeenCalledWith('sonbahar');
  });

  it('arınma önizlemesini ve alan hatalarını gösterir', async () => {
    const { rerender } = await renderWithProviders(
      <TreatmentForm
        {...props({
          preview: { kind: 'until', date: '05.01.2027' },
          errors: { endedOn: 'before_start', withdrawalDays: 'invalid' },
        })}
      />,
    );
    expect(
      screen.getByText('Bal hasadı şu tarihe kadar yapılmamalı: 05.01.2027'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Bitiş başlangıçtan önce olamaz.')).toBeOnTheScreen();
    expect(screen.getByText('Yalnızca rakam yaz (0–365).')).toBeOnTheScreen();

    await rerender(<TreatmentForm {...props({ preview: { kind: 'none' } })} />);
    expect(screen.getByText('Bu ilaç için arınma süresi yok.')).toBeOnTheScreen();
  });
});
