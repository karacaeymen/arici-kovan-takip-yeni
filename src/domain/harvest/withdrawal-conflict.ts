import type { Treatment } from '../entities/treatment';
import { type CalendarDate, compareCalendarDates } from '../shared/timestamps';

// Bal sağımı ile ilaç arınma süresinin çakışması (TODO.md T3.5). Saf fonksiyonlar.
// Arınma süresi ilacın son uygulandığı günden (bitiş; yoksa başlangıç) sonra sayılır. Temkinli
// kural: son uygulama günü ve ardından gelen `withdrawalDays` gün yasaktır; bal en erken
// `son gün + withdrawalDays + 1` günü sağılabilir. Arınma süresi 0 olan ilaçta da uygulama
// günleri yasaktır (çıtalar kovandayken sağım yapılmaz).
// Bitiş tarihi girilmemiş ilaçlama sürüyor sayılır: sağım günü ya da öncesinde başladıysa
// çakışır ve güvenli gün bilinmez (`safeOn: null`). Sağımdan sonra başlayan ilaçlama çakışmaz.

/** Çakışma hesabı için ilaçlamanın gereken alanları. */
export type WithdrawalTreatment = Pick<Treatment, 'startedOn' | 'endedOn' | 'withdrawalDays'>;

export interface WithdrawalConflict<T extends WithdrawalTreatment = Treatment> {
  treatment: T;
  /** Balın sağılabileceği ilk gün; ilaçlama bitmediyse `null`. */
  safeOn: CalendarDate | null;
}

/** Takvim gününe gün ekler (`2026-02-27` + 2 → `2026-03-01`); saat diliminden bağımsızdır. */
export function addCalendarDays(date: CalendarDate, days: number): CalendarDate {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** Balın sağılabileceği ilk gün; ilaçlama sürüyorsa `null`. */
export function withdrawalSafeDate(treatment: WithdrawalTreatment): CalendarDate | null {
  if (treatment.endedOn === null) return null;
  return addCalendarDays(treatment.endedOn, treatment.withdrawalDays + 1);
}

/**
 * Sağım gününde arınma süresi dolmamış ilaçlamalar. Süren ilaçlamalar önce, sonra güvenli günü
 * en geç olan önce gelir.
 */
export function findWithdrawalConflicts<T extends WithdrawalTreatment>(
  treatments: readonly T[],
  harvestedOn: CalendarDate,
): WithdrawalConflict<T>[] {
  const conflicts: WithdrawalConflict<T>[] = [];
  for (const treatment of treatments) {
    if (compareCalendarDates(treatment.startedOn, harvestedOn) > 0) continue;
    const safeOn = withdrawalSafeDate(treatment);
    if (safeOn === null || compareCalendarDates(harvestedOn, safeOn) < 0) {
      conflicts.push({ treatment, safeOn });
    }
  }
  return conflicts.sort((a, b) => {
    if (a.safeOn === null || b.safeOn === null) {
      return (a.safeOn === null ? 0 : 1) - (b.safeOn === null ? 0 : 1);
    }
    return compareCalendarDates(b.safeOn, a.safeOn);
  });
}
