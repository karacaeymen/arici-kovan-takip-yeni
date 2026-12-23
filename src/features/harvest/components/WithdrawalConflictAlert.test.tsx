import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { WithdrawalConflictAlert } from './WithdrawalConflictAlert';

describe('WithdrawalConflictAlert', () => {
  it('kovanı, ilacı ve en erken sağım gününü listeler; onay ve vazgeçi iletir', async () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    await renderWithProviders(
      <WithdrawalConflictAlert
        conflicts={[
          { hiveNumber: 7, productCode: 'oxalic-acid', safeOn: null },
          { hiveNumber: 3, productCode: 'amitraz', safeOn: '2026-08-25' },
        ]}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('Arınma süresi dolmadı')).toBeOnTheScreen();
    expect(screen.getByText('No. 7 · oxalic-acid')).toBeOnTheScreen();
    expect(screen.getByText('İlaçlama sürüyor; önce bitiş gününü gir')).toBeOnTheScreen();
    expect(screen.getByText('No. 3 · amitraz')).toBeOnTheScreen();
    expect(screen.getByText('En erken 25.08.2026 günü sağılabilir')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Yine de kaydet' }));
    expect(onConfirm).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('çakışma yoksa görünmez', async () => {
    await renderWithProviders(
      <WithdrawalConflictAlert conflicts={null} onCancel={jest.fn()} onConfirm={jest.fn()} />,
    );
    expect(screen.queryByText('Arınma süresi dolmadı')).toBeNull();
  });
});
