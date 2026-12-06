import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { HiveFilterBar, type HiveFilterBarProps } from './HiveFilterBar';

const props = (overrides: Partial<HiveFilterBarProps> = {}): HiveFilterBarProps => ({
  query: '',
  status: 'active',
  statuses: ['active', 'all', 'dead', 'sold', 'merged'],
  counts: { active: 8, all: 10, dead: 2, sold: 0, merged: 0 },
  shown: 8,
  canSelect: true,
  onQueryChange: jest.fn(),
  onStatusChange: jest.fn(),
  onSelect: jest.fn(),
  ...overrides,
});

describe('HiveFilterBar', () => {
  it('aramayı ve durum seçimini dışarı verir; boş durumları gizler', async () => {
    const p = props();
    await renderWithProviders(<HiveFilterBar {...p} />);

    await fireEvent.changeText(screen.getByLabelText('Kovan ara'), '12');
    expect(p.onQueryChange).toHaveBeenCalledWith('12');
    expect(screen.getByText('Aktif (8)')).toBeOnTheScreen();
    expect(screen.getByText('Tümü (10)')).toBeOnTheScreen();
    expect(screen.queryByText('Satıldı (0)')).toBeNull();
    await fireEvent.press(screen.getByText('Öldü (2)'));
    expect(p.onStatusChange).toHaveBeenCalledWith('dead');
    expect(screen.getByText('8 kovan')).toBeOnTheScreen();
  });

  it('"Seç" düğmesi seçim modunu açar; seçimdeyken ya da liste boşken görünmez', async () => {
    const p = props();
    const view = await renderWithProviders(<HiveFilterBar {...p} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Seç' }));
    expect(p.onSelect).toHaveBeenCalled();

    await view.rerender(<HiveFilterBar {...props({ canSelect: false })} />);
    expect(screen.queryByRole('button', { name: 'Seç' })).toBeNull();
    await view.rerender(<HiveFilterBar {...props({ shown: 0 })} />);
    expect(screen.queryByRole('button', { name: 'Seç' })).toBeNull();
  });
});
