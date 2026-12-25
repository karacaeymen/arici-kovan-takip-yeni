import { renderWithProviders, screen } from '@/test-utils/render';

import { TreatmentWithdrawalPreview } from './TreatmentWithdrawalPreview';

describe('TreatmentWithdrawalPreview', () => {
  it('arınmanın son gününü ya da arınma olmadığını yazar', async () => {
    const { rerender } = await renderWithProviders(
      <TreatmentWithdrawalPreview preview={{ kind: 'until', date: '05.01.2027' }} />,
    );
    expect(
      screen.getByText('Bal hasadı şu tarihe kadar yapılmamalı: 05.01.2027'),
    ).toBeOnTheScreen();

    await rerender(<TreatmentWithdrawalPreview preview={{ kind: 'none' }} />);
    expect(screen.getByText('Bu ilaç için arınma süresi yok.')).toBeOnTheScreen();
  });
});
