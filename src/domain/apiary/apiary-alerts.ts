import { varroaLevel } from '../inspection/varroa-rate';
import { type CalendarDate, calendarDateOf, compareCalendarDates } from '../shared/timestamps';
import { addCalendarDays, withdrawalEndsOn } from '../treatment/withdrawal-period';

import {
  activeHivesOf,
  activeWithdrawalsByHive,
  type ApiaryRecords,
  daysSince,
  latestInspectionByHive,
  latestVarroaRateByHive,
} from './apiary-stats';

// Arılık özet panelinin uyarıları (TODO.md T3.7). Saf fonksiyonlar; yalnızca aktif kovanlar.
// - Kraliçe: son denetimde "kraliçesiz" ya da "kraliçe görülmedi" yazılmış kovanlar.
// - Varroa: son ölçülen oranı yüksek (`varroaLevel` = high) kovanlar; ölçümsüz denetim eski
//   ölçümü silmez, yeni ölçüm yapılana kadar uyarı sürer.
// - Denetim: 21 gündür denetlenmeyen kovanlar; hiç denetlenmediyse kovanın eklendiği günden sayılır
//   (yeni eklenen kovan hemen uyarı vermesin).
// - Arınma: bugün arınma süresinde olan kovanlar ve hasadın yapılabileceği ilk gün.

export type ApiaryAlertKind =
  'queenless' | 'queenNotSeen' | 'highVarroa' | 'notInspected' | 'withdrawal';

export interface ApiaryAlertHive {
  number: number;
  /** Yalnızca arınma uyarısında: hasadın yapılabileceği ilk gün. */
  safeOn?: CalendarDate;
}

export interface ApiaryAlert {
  kind: ApiaryAlertKind;
  /** Uyarıdaki kovanlar, numaraya göre; boş uyarı listeye girmez. */
  hives: ApiaryAlertHive[];
}

export const STALE_INSPECTION_DAYS = 21;

/** Uyarılar önem sırasıyla: kraliçesiz, yüksek varroa, kraliçe görülmedi, denetim, arınma. */
export function computeApiaryAlerts(
  records: Pick<ApiaryRecords, 'hives' | 'inspections' | 'treatments'>,
  now: Date,
): ApiaryAlert[] {
  const active = activeHivesOf(records.hives);
  const latest = latestInspectionByHive(records.inspections);
  const rates = latestVarroaRateByHive(records.inspections);
  const today = calendarDateOf(now);
  const withdrawals = activeWithdrawalsByHive(records.treatments, today);

  const numbersWhere = (test: (hiveId: string) => boolean): ApiaryAlertHive[] =>
    active.filter((hive) => test(hive.id)).map((hive) => ({ number: hive.number }));

  const alerts: ApiaryAlert[] = [
    { kind: 'queenless', hives: numbersWhere((id) => latest.get(id)?.queenStatus === 'queenless') },
    {
      kind: 'highVarroa',
      hives: numbersWhere((id) => {
        const rate = rates.get(id);
        return rate !== undefined && varroaLevel(rate) === 'high';
      }),
    },
    {
      kind: 'queenNotSeen',
      hives: numbersWhere((id) => latest.get(id)?.queenStatus === 'not_seen'),
    },
    {
      kind: 'notInspected',
      hives: active
        .filter((hive) => {
          const since = latest.get(hive.id)?.inspectedAt ?? hive.createdAt;
          return daysSince(since, now) >= STALE_INSPECTION_DAYS;
        })
        .map((hive) => ({ number: hive.number })),
    },
    {
      kind: 'withdrawal',
      hives: active.flatMap((hive) => {
        const treatments = withdrawals.get(hive.id);
        if (!treatments) return [];
        const lastDay = treatments
          .map((treatment) => withdrawalEndsOn(treatment)!)
          .reduce((a, b) => (compareCalendarDates(a, b) >= 0 ? a : b));
        return [{ number: hive.number, safeOn: addCalendarDays(lastDay, 1) }];
      }),
    },
  ];
  return alerts.filter((alert) => alert.hives.length > 0);
}
