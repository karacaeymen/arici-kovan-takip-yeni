import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { FeedingForm, type FeedingFormProps } from './FeedingForm';

const props = (overrides: Partial<FeedingFormProps> = {}): FeedingFormProps => ({
  values: { feedType: 'fondant', amount: '0,5', unit: 'kg', fedOn: '23.12.2026', notes: '' },
  errors: {},
  total: { hiveCount: 12, amountPerHive: 0.5, unit: 'kg', total: 6 },
  onFeedTypeChange: jest.fn(),
  onAmountChange: jest.fn(),
  onUnitChange: jest.fn(),
  onFedOnChange: jest.fn(),
  onNotesChange: jest.fn(),
  ...overrides,
});

describe('FeedingForm', () => {
  it('toplamı gösterir ve alan değişikliklerini iletir', async () => {
    const p = props();
    await renderWithProviders(<FeedingForm {...p} />);
    expect(screen.getByText('12 kovan × 0,5 kg = 6 kg')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'kg' })).toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: 'L' }));
    expect(p.onUnitChange).toHaveBeenCalledWith('l');
    await fireEvent.changeText(screen.getByDisplayValue('0,5'), '1');
    expect(p.onAmountChange).toHaveBeenCalledWith('1');
    await fireEvent.changeText(screen.getByPlaceholderText('Ör. 1:1 şurup, akşam verildi'), 'a');
    expect(p.onNotesChange).toHaveBeenCalledWith('a');
  });

  it('hataları gösterir; miktar yoksa toplam gizlenir', async () => {
    await renderWithProviders(
      <FeedingForm
        {...props({
          total: null,
          errors: { amount: 'invalid', fedOn: 'future', notes: 'too_long' },
        })}
      />,
    );
    expect(screen.queryByText(/kovan ×/)).toBeNull();
    expect(screen.getByText('Miktarı rakamla yaz (ör. 1,5; en çok 1000).')).toBeOnTheScreen();
    expect(screen.getByText('Besleme günü gelecekte olamaz.')).toBeOnTheScreen();
    expect(screen.getByText('Notlar en fazla 2000 karakter olabilir.')).toBeOnTheScreen();
  });
});
