import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { TreatmentEndForm, type TreatmentEndFormProps } from './TreatmentEndForm';

const props = (overrides: Partial<TreatmentEndFormProps> = {}): TreatmentEndFormProps => ({
  productName: 'Rulamit-Va',
  startedOn: '2026-12-20',
  endedOn: '23.12.2026',
  preview: null,
  onEndedOnChange: jest.fn(),
  ...overrides,
});

describe('TreatmentEndForm', () => {
  it('ilacı ve başlangıcı gösterir, bitiş gününü iletir', async () => {
    const p = props({ preview: { kind: 'until', date: '22.01.2027' } });
    await renderWithProviders(<TreatmentEndForm {...p} />);

    expect(screen.getByRole('header', { name: 'Rulamit-Va' })).toBeOnTheScreen();
    expect(screen.getByText('Başlangıç: 20.12.2026')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('23.12.2026')).toBeOnTheScreen();
    expect(
      screen.getByText('Bal hasadı şu tarihe kadar yapılmamalı: 22.01.2027'),
    ).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Bitiş günü'), '22.12.2026');
    expect(p.onEndedOnChange).toHaveBeenCalledWith('22.12.2026');
  });

  it.each([
    ['required', 'Bitiş gününü yaz.'],
    ['invalid', 'Tarihi GG.AA.YYYY olarak yaz.'],
    ['future', 'Bitiş bugünden sonra olamaz.'],
    ['before_start', 'Bitiş başlangıçtan önce olamaz.'],
  ] as const)('"%s" hatasını yazar', async (error, message) => {
    await renderWithProviders(<TreatmentEndForm {...props({ error })} />);
    expect(screen.getByText(message)).toBeOnTheScreen();
  });
});
