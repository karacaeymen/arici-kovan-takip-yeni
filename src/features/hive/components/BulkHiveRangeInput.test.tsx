import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { type BulkHiveRangeInputProps, BulkHiveRangeInput } from './BulkHiveRangeInput';

function render(overrides: Partial<BulkHiveRangeInputProps> = {}) {
  const props: BulkHiveRangeInputProps = {
    from: '1',
    to: '',
    errors: {},
    count: null,
    max: 100,
    onChangeFrom: jest.fn(),
    onChangeTo: jest.fn(),
    ...overrides,
  };
  return { props, view: renderWithProviders(<BulkHiveRangeInput {...props} />) };
}

describe('BulkHiveRangeInput', () => {
  it('iki alanı dışarı verir; aralık yokken sınırı söyler', async () => {
    const { props, view } = render();
    await view;

    expect(screen.getByText('Tek seferde en fazla 100 kovan.')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('İlk numara'), '5');
    await fireEvent.changeText(screen.getByLabelText('Son numara'), '9');
    expect(props.onChangeFrom).toHaveBeenCalledWith('5');
    expect(props.onChangeTo).toHaveBeenCalledWith('9');
  });

  it('geçerli aralıkta kaç kovan ekleneceğini söyler', async () => {
    await render({ from: ' 5', to: '9 ', count: 5 }).view;
    expect(screen.getByText('5 kovan eklenecek: 5–9')).toBeOnTheScreen();
  });

  it('alan ve aralık hatalarını gösterir', async () => {
    await render({ errors: { from: 'required', to: 'out_of_range' } }).view;
    expect(screen.getByText('Kovan numarasını yaz.')).toBeOnTheScreen();
    expect(screen.getByText('Numara 1 ile 99999 arasında olmalı.')).toBeOnTheScreen();
  });

  it.each([
    [{ range: 'order' as const }, 'Son numara ilk numaradan küçük olamaz.'],
    [{ range: 'too_many' as const }, 'Tek seferde en fazla 100 kovan eklenebilir.'],
    [
      { range: 'taken' as const, taken: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
      'Bu numaralar işletmende kullanılıyor: 1, 2, 3, 4, 5, 6, 7, 8 …',
    ],
  ])('aralık hatası %j', async (errors, message) => {
    await render({ errors, count: 3 }).view;
    expect(screen.getByText(message)).toBeOnTheScreen();
  });
});
