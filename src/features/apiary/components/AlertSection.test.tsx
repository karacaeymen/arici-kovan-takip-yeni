import { renderWithProviders, screen } from '@/test-utils/render';

import { AlertSection } from './AlertSection';

describe('AlertSection', () => {
  it('uyarı yoksa "Her şey yolunda" der', async () => {
    await renderWithProviders(<AlertSection alerts={[]} />);
    expect(screen.getByText('Her şey yolunda')).toBeOnTheScreen();
  });

  it('her uyarıyı kovan numaralarıyla, arınmayı güvenli günle gösterir', async () => {
    await renderWithProviders(
      <AlertSection
        alerts={[
          { kind: 'queenless', hives: [{ number: 3 }, { number: 7 }] },
          { kind: 'notInspected', hives: [{ number: 12 }] },
          {
            kind: 'withdrawal',
            hives: [
              { number: 2, safeOn: '2027-01-12' },
              { number: 5, safeOn: '2027-01-03' },
            ],
          },
        ]}
      />,
    );

    expect(screen.queryByText('Her şey yolunda')).toBeNull();
    expect(screen.getByLabelText('Kraliçesiz, Kovan 3, 7')).toBeOnTheScreen();
    expect(screen.getByLabelText('21 gündür bakılmadı, Kovan 12')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Kovan 2: 12.01.2027 gününden itibaren hasat\nKovan 5: 03.01.2027 gününden itibaren hasat',
      ),
    ).toBeOnTheScreen();
  });
});
