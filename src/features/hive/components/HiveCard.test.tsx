import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { HiveCard, type HiveCardProps } from './HiveCard';

const props = (overrides: Partial<HiveCardProps> = {}): HiveCardProps => ({
  id: 'k1',
  number: 12,
  name: 'Ana kovan',
  status: 'active',
  apiaryName: null,
  selecting: false,
  selected: false,
  onToggle: jest.fn(),
  onOpen: jest.fn(),
  onLongPress: jest.fn(),
  ...overrides,
});

describe('HiveCard', () => {
  it('memo ile sarılıdır (200 kovanlık listede yalnızca değişen satır çizilir)', () => {
    expect((HiveCard as unknown as { $$typeof: symbol }).$$typeof).toBe(Symbol.for('react.memo'));
  });

  it('numara, ad ve durum etiketini gösterir; basılı tutunca seçimi açar', async () => {
    const p = props();
    await renderWithProviders(<HiveCard {...p} />);

    // Altıgen plakada "No." ve numara ayrı satırlardadır (tasarım v5).
    expect(screen.getByText('No.')).toBeOnTheScreen();
    expect(screen.getByText('12')).toBeOnTheScreen();
    expect(screen.getByText('Ana kovan')).toBeOnTheScreen();
    expect(screen.getByText('Aktif')).toBeOnTheScreen();
    await fireEvent(screen.getByRole('button', { name: 'No. 12, Ana kovan' }), 'longPress');
    expect(p.onLongPress).toHaveBeenCalledWith('k1');
  });

  it('seçim modu dışında dokununca kovanı açar', async () => {
    const p = props();
    await renderWithProviders(<HiveCard {...p} />);

    await fireEvent.press(screen.getByRole('button', { name: 'No. 12, Ana kovan' }));

    expect(p.onOpen).toHaveBeenCalledWith('k1');
    expect(p.onToggle).not.toHaveBeenCalled();
  });

  it('arılığı ve aktif olmayan durumu gösterir', async () => {
    await renderWithProviders(
      <HiveCard {...props({ name: null, apiaryName: 'Yayla', status: 'dead' })} />,
    );
    expect(screen.getByText('Yayla')).toBeOnTheScreen();
    expect(screen.getByText('Öldü')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'No. 12, Yayla, Öldü' })).toBeOnTheScreen();
  });

  it('seçim modunda onay kutusudur; dokununca seçer', async () => {
    const p = props({ selecting: true, selected: true });
    await renderWithProviders(<HiveCard {...p} />);

    const box = screen.getByRole('checkbox', { name: 'No. 12, Ana kovan' });
    expect(box).toBeChecked();
    await fireEvent.press(box);
    expect(p.onToggle).toHaveBeenCalledWith('k1');
    expect(p.onOpen).not.toHaveBeenCalled();
  });
});
