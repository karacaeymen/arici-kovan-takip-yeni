import { renderWithProviders, screen } from '@/test-utils/render';

import { HiveOverviewCard, type HiveOverviewCardProps } from './HiveOverviewCard';

const props = (overrides: Partial<HiveOverviewCardProps> = {}): HiveOverviewCardProps => ({
  number: 12,
  name: 'Ana kovan',
  apiaryName: 'Yayla',
  status: 'active',
  queen: { color: 'blue', yearLabel: '25', birthYear: 2025, ageYears: 1 },
  lastInspectionOn: '2026-06-08',
  withdrawal: null,
  ...overrides,
});

describe('HiveOverviewCard', () => {
  it('numara, ad, arılık, durum, kraliçe ve son denetimi gösterir', async () => {
    await renderWithProviders(<HiveOverviewCard {...props()} />);
    expect(screen.getByText('12')).toBeOnTheScreen();
    expect(screen.getByText('Ana kovan')).toBeOnTheScreen();
    expect(screen.getByText('Yayla')).toBeOnTheScreen();
    expect(screen.getByText('Aktif')).toBeOnTheScreen();
    expect(screen.getByText('Kraliçe: 2025 doğumlu · 1 yaşında')).toBeOnTheScreen();
    expect(screen.getByText('Son denetim: 08.06.2026')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('kraliçe ve denetim yoksa bunu yazar; arınma uyarısını gösterir', async () => {
    await renderWithProviders(
      <HiveOverviewCard
        {...props({
          queen: null,
          lastInspectionOn: null,
          status: 'dead',
          withdrawal: { product: 'Oksalik asit', endsOn: '2026-06-17', ongoing: false },
        })}
      />,
    );
    expect(screen.getByText('Kayıtlı kraliçe yok')).toBeOnTheScreen();
    expect(screen.getByText('Henüz denetim yok')).toBeOnTheScreen();
    expect(screen.getByText('Öldü')).toBeOnTheScreen();
    expect(
      screen.getByText('Arınma süresi: 17.06.2026 gününe kadar bal sağma (Oksalik asit)'),
    ).toBeOnTheScreen();
  });

  it('süren ilaçlamada tarih yerine "sürüyor" der; bu yıl doğan kraliçeyi yazar', async () => {
    await renderWithProviders(
      <HiveOverviewCard
        {...props({
          queen: { color: null, yearLabel: null, birthYear: null, ageYears: null },
          withdrawal: { product: 'Apivar', endsOn: '2026-07-01', ongoing: true },
        })}
      />,
    );
    expect(screen.getByText('Kraliçe: doğum yılı bilinmiyor')).toBeOnTheScreen();
    expect(screen.getByText('İlaçlama sürüyor (Apivar): bal sağma')).toBeOnTheScreen();
  });
});
