import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { QuietHoursPicker } from './QuietHoursPicker';

const SAME = 'Başlangıç ve bitiş aynı olduğu için sessiz saat uygulanmıyor.';

describe('QuietHoursPicker', () => {
  it('başlangıç ve bitişi yarım saatlik adımla kaydırır', async () => {
    const onShift = jest.fn();
    await renderWithProviders(
      <QuietHoursPicker
        value={{ start: '22:00', end: '07:00' }}
        onToggle={jest.fn()}
        onShift={onShift}
      />,
    );

    expect(screen.getByText('22:00')).toBeOnTheScreen();
    expect(screen.getByText('07:00')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Başlangıç saati artır' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Bitiş saati azalt' }));

    expect(onShift.mock.calls).toEqual([
      ['start', 30],
      ['end', -30],
    ]);
    expect(screen.queryByText(SAME)).toBeNull();
  });

  it('kapalıyken saatleri göstermez; anahtar açar', async () => {
    const onToggle = jest.fn();
    await renderWithProviders(
      <QuietHoursPicker value={null} onToggle={onToggle} onShift={jest.fn()} />,
    );

    expect(screen.queryByText('Başlangıç saati')).toBeNull();
    await fireEvent.press(screen.getByRole('switch', { name: 'Sessiz saatler' }));
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('başlangıç ve bitiş aynıysa uygulanmadığını söyler', async () => {
    await renderWithProviders(
      <QuietHoursPicker
        value={{ start: '07:00', end: '07:00' }}
        onToggle={jest.fn()}
        onShift={jest.fn()}
      />,
    );
    expect(screen.getByText(SAME)).toBeOnTheScreen();
  });
});
