import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { RelocationTargetPicker } from './RelocationTargetPicker';

const OPTIONS = [
  { id: 'a', name: 'Yayla', current: true },
  { id: 'b', name: 'Ova', current: false },
];

describe('RelocationTargetPicker', () => {
  it('seçili hedefi işaretler; şu anki arılık seçilemez', async () => {
    const onChange = jest.fn();
    await renderWithProviders(
      <RelocationTargetPicker options={OPTIONS} value="b" error={null} onChange={onChange} />,
    );

    expect(screen.getByRole('radio', { name: 'Ova' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Yayla, Şu anki arılık' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('radio', { name: 'Ova' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('hatayı gösterir', async () => {
    await renderWithProviders(
      <RelocationTargetPicker options={OPTIONS} value={null} error="same" onChange={jest.fn()} />,
    );
    expect(screen.getByText('Seçilen kovanlar zaten bu arılıkta.')).toBeOnTheScreen();
  });
});
