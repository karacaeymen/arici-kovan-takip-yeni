import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { NotificationToggleRow } from './NotificationToggleRow';

describe('NotificationToggleRow', () => {
  it('durumu okunan tek anahtardır; satıra basınca tersine çevirir', async () => {
    const onChange = jest.fn();
    const row = (value: boolean) => (
      <NotificationToggleRow label="Hatırlatma" hint="Açıklama" value={value} onChange={onChange} />
    );
    const { rerender } = await renderWithProviders(row(true));

    const toggle = screen.getByRole('switch', { name: 'Hatırlatma' });
    expect(toggle).toBeChecked();
    expect(toggle).toHaveStyle({ minHeight: 56 });
    await fireEvent.press(toggle);
    expect(onChange).toHaveBeenLastCalledWith(false);

    await rerender(row(false));
    expect(screen.getByRole('switch', { name: 'Hatırlatma' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('switch', { name: 'Hatırlatma' }));
    expect(onChange).toHaveBeenLastCalledWith(true);
  });
});
