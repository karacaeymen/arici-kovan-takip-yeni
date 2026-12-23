import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { HiveQuickActions } from './HiveQuickActions';

describe('HiveQuickActions', () => {
  it.each([
    ['Denetle', 'inspect'],
    ['İlaçla', 'treat'],
    ['Besle', 'feed'],
    ['Bal sağ', 'harvest'],
    ['Taşı', 'relocate'],
    ['QR etiket', 'qr'],
    ['Kraliçe', 'queen'],
  ])('"%s" düğmesi %s işlemini bildirir', async (label, action) => {
    const onAction = jest.fn();
    await renderWithProviders(<HiveQuickActions onAction={onAction} />);
    await fireEvent.press(screen.getByRole('button', { name: label }));
    expect(onAction).toHaveBeenCalledWith(action);
  });
});
