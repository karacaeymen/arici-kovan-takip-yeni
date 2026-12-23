import { type CalendarDate, compareCalendarDates } from '../shared/timestamps';

// İlaçlamadan sonra arınma süresi (TODO.md T3.3). Saf fonksiyonlar.
// Arınma süresi, uygulamanın bittiği günden (`endedOn`) sayılır: ilaç kovandan çıkarılana kadar
// bal ilaçla temas eder. Uygulama henüz bitmediyse (bitiş günü boş) başlangıç gününden sayılır;
// bu bir alt sınırdır, bitiş günü yazılınca tarih ileri kayar. Dönen gün arınmanın **son**
// günüdür (dahil): bal hasadı ertesi günden itibaren yapılabilir. Arınma süresi 0 olan üründe
// (ör. etiketinde "bal için arınma gerekmez" yazan) arınma yoktur.

export interface WithdrawalInput {
  startedOn: CalendarDate;
  endedOn: CalendarDate | null;
  withdrawalDays: number;
}

/** Takvim gününe gün ekler (`2026-12-30` + 3 → `2027-01-02`); saat diliminden bağımsızdır. */
export function addCalendarDays(date: CalendarDate, days: number): CalendarDate {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  const pad = (value: number, length = 2) => String(value).padStart(length, '0');
  return `${pad(shifted.getUTCFullYear(), 4)}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}

/** Arınmanın son günü (dahil); arınma süresi 0 ise `null` (arınma yok). */
export function withdrawalEndsOn({
  startedOn,
  endedOn,
  withdrawalDays,
}: WithdrawalInput): CalendarDate | null {
  if (withdrawalDays <= 0) return null;
  return addCalendarDays(endedOn ?? startedOn, withdrawalDays);
}

/** `today` arınma süresinin içinde mi: başlangıçtan arınmanın son gününe kadar (ikisi de dahil). */
export function isInWithdrawal(treatment: WithdrawalInput, today: CalendarDate): boolean {
  const endsOn = withdrawalEndsOn(treatment);
  if (endsOn === null) return false;
  return (
    compareCalendarDates(today, treatment.startedOn) >= 0 &&
    compareCalendarDates(today, endsOn) <= 0
  );
}
