import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { ExportFilterForm, type ExportFilterFormProps } from './ExportFilterForm';

const props = (overrides: Partial<ExportFilterFormProps> = {}): ExportFilterFormProps => ({
  values: { dataset: 'inspections', apiaryId: IDS.apiary, from: '', to: '' },
  errors: {},
  apiaries: [
    { id: IDS.apiary2, name: 'Köy' },
    { id: IDS.apiary, name: 'Yayla' },
  ],
  counts: { hives: 12, inspections: 30, treatments: 4, feedings: 0, harvests: 2 },
  onChange: jest.fn(),
  ...overrides,
});

describe('ExportFilterForm', () => {
  it('beş veri kümesini sayılarıyla, arılıkları "Tüm arılıklar"la gösterir', async () => {
    const p = props();
    await renderWithProviders(<ExportFilterForm {...p} />);

    for (const name of [
      'Kovanlar (12)',
      'Denetimler (30)',
      'İlaçlamalar (4)',
      'Beslemeler (0)',
      'Bal sağımları (2)',
    ]) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }
    expect(screen.getByRole('button', { name: 'Denetimler (30)' })).toBeSelected();
    expect(screen.getByRole('radio', { name: 'Yayla' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Tüm arılıklar' })).not.toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: 'Tüm arılıklar' }));
    expect(p.onChange).toHaveBeenCalledWith({ apiaryId: null });
    await fireEvent.press(screen.getByRole('button', { name: 'Bal sağımları (2)' }));
    expect(p.onChange).toHaveBeenCalledWith({ dataset: 'harvests' });
    await fireEvent.changeText(screen.getByLabelText('Bitiş tarihi'), '31.12.2026');
    expect(p.onChange).toHaveBeenCalledWith({ to: '31.12.2026' });
  });

  it('kovan listesinde tarih süzgecinin olmadığını söyler', async () => {
    await renderWithProviders(
      <ExportFilterForm
        {...props({ values: { dataset: 'hives', apiaryId: null, from: '', to: '' } })}
      />,
    );
    expect(screen.getByText('Kovan listesi tarihe göre süzülmez.')).toBeOnTheScreen();
  });

  it('tarih hatalarını gösterir; kilitliyken seçim yapılamaz', async () => {
    const p = props({ errors: { to: 'invalid' }, disabled: true });
    await renderWithProviders(<ExportFilterForm {...p} />);

    expect(screen.getByText('Tarihi GG.AA.YYYY biçiminde yaz.')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Köy' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Kovanlar (12)' })).toBeDisabled();
  });
});
