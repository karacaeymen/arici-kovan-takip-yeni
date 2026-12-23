import { createDictationView } from '@/test-utils/dictation-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { HarvestForm, type HarvestFormProps } from './HarvestForm';

const props = (overrides: Partial<HarvestFormProps> = {}): HarvestFormProps => ({
  numbers: [4],
  values: { harvestedOn: '20.08.2026', frameCount: '', weightKg: '', notes: '' },
  errors: {},
  failed: false,
  setHarvestedOn: jest.fn(),
  setFrameCount: jest.fn(),
  setWeightKg: jest.fn(),
  setNotes: jest.fn(),
  dictation: createDictationView(),
  onSubmit: jest.fn(),
  ...overrides,
});

describe('HarvestForm', () => {
  it('kovanı ve alanları gösterir; değişiklikleri ve kaydı iletir', async () => {
    const p = props();
    await renderWithProviders(<HarvestForm {...p} />);

    expect(screen.getByText('No. 4 kovanı')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('20.08.2026')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Sağım günü'), '19.08.2026');
    expect(p.setHarvestedOn).toHaveBeenCalledWith('19.08.2026');
    await fireEvent.changeText(screen.getByLabelText('Bal (kg)'), '12,5');
    expect(p.setWeightKg).toHaveBeenCalledWith('12,5');
    await fireEvent.changeText(screen.getByLabelText('Sağılan çerçeve'), '6');
    expect(p.setFrameCount).toHaveBeenCalledWith('6');
    await fireEvent.changeText(screen.getByLabelText('Notlar'), 'kestane');
    expect(p.setNotes).toHaveBeenCalledWith('kestane');
    await fireEvent.press(screen.getByRole('button', { name: 'Sağımı kaydet' }));
    expect(p.onSubmit).toHaveBeenCalled();
  });

  it('toplu sağımda kovanları kısaltır; hataları gösterir', async () => {
    await renderWithProviders(
      <HarvestForm
        {...props({
          numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          errors: { harvestedOn: 'future', amount: 'required', frameCount: 'invalid' },
          failed: true,
        })}
      />,
    );
    expect(
      screen.getByText('10 kovan: No. 1, 2, 3, 4, 5, 6, 7, 8 ve 2 kovan daha'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Sağım günü gelecekte olamaz.')).toBeOnTheScreen();
    expect(screen.getByText('Çerçeve sayısını ya da kiloyu yaz.')).toBeOnTheScreen();
    expect(screen.getByText('Yalnızca rakam yaz (1–100).')).toBeOnTheScreen();
    expect(screen.getByText('Kaydedilemedi. Tekrar dene.')).toBeOnTheScreen();
  });

  it('birkaç kovanı tam listeler', async () => {
    await renderWithProviders(<HarvestForm {...props({ numbers: [2, 5] })} />);
    expect(screen.getByText('2 kovan: No. 2, 5')).toBeOnTheScreen();
  });
});
