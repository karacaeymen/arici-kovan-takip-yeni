import type { Harvest } from '../entities/harvest';
import type { Hive } from '../entities/hive';
import type { Inspection } from '../entities/inspection';
import type { Treatment } from '../entities/treatment';
import { varroaRatePercent } from '../inspection/varroa-rate';
import { type CalendarDate, calendarDateOf } from '../shared/timestamps';
import { isInWithdrawal } from '../treatment/withdrawal-period';

// Arılık özet panelinin sayıları (TODO.md T3.7). Saf fonksiyonlar.
// Kayıtlar işletme genelinden gelebilir; yalnızca arılıktaki kovanlarınki sayılır. Denetim,
// arınma ve varroa yalnızca aktif kovanlarda; bu sezonun balı arılıktaki bütün kovanlarda
// (sonradan satılan kovanın balı da bu yıl alınmıştır) hesaplanır. Sezon takvim yılıdır.

/** Panelin okuduğu kayıtlar; sıra önemli değildir. */
export interface ApiaryRecords {
  hives: Hive[];
  inspections: Inspection[];
  treatments: Treatment[];
  harvests: Harvest[];
}

export interface ApiaryStats {
  totalHives: number;
  activeHives: number;
  /** Son 14 günde denetlenen aktif kovan. */
  inspectedRecently: number;
  /** 14 gündür (ya da hiç) denetlenmeyen aktif kovan. */
  notInspectedRecently: number;
  /** Bugün arınma süresinde olan aktif kovan. */
  inWithdrawal: number;
  /** Bu takvim yılındaki hasatların toplam ağırlığı (kg, bir ondalık). */
  seasonHoneyKg: number;
  /** Kovanların son ölçülen varroa oranlarının ortalaması (%); ölçüm yoksa `null`. */
  averageVarroaPercent: number | null;
}

export const RECENT_INSPECTION_DAYS = 14;
export const DAY_MS = 24 * 60 * 60 * 1000;

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Arılığın aktif kovanları, numaraya göre. */
export function activeHivesOf(hives: Hive[]): Hive[] {
  return hives.filter((hive) => hive.status === 'active').sort((a, b) => a.number - b.number);
}

/** Her kovanın en yeni denetimi. */
export function latestInspectionByHive(inspections: Inspection[]): Map<string, Inspection> {
  const latest = new Map<string, Inspection>();
  for (const inspection of inspections) {
    const current = latest.get(inspection.hiveId);
    if (!current || Date.parse(inspection.inspectedAt) > Date.parse(current.inspectedAt)) {
      latest.set(inspection.hiveId, inspection);
    }
  }
  return latest;
}

/** Her kovanın oranı hesaplanabilen en yeni varroa ölçümü (%). */
export function latestVarroaRateByHive(inspections: Inspection[]): Map<string, number> {
  const sampled = inspections.filter(
    (i) => varroaRatePercent(i.varroaMiteCount, i.varroaSampleSize) !== null,
  );
  const rates = new Map<string, number>();
  for (const [hiveId, inspection] of latestInspectionByHive(sampled)) {
    rates.set(hiveId, varroaRatePercent(inspection.varroaMiteCount, inspection.varroaSampleSize)!);
  }
  return rates;
}

/** Bugün arınma süresinde olan ilaçlamalar, kovana göre. */
export function activeWithdrawalsByHive(
  treatments: Treatment[],
  today: CalendarDate,
): Map<string, Treatment[]> {
  const byHive = new Map<string, Treatment[]>();
  for (const treatment of treatments) {
    if (!isInWithdrawal(treatment, today)) continue;
    byHive.set(treatment.hiveId, [...(byHive.get(treatment.hiveId) ?? []), treatment]);
  }
  return byHive;
}

/** Zaman damgasından `now`a kadar geçen tam gün. */
export function daysSince(timestamp: string, now: Date): number {
  return Math.floor((now.getTime() - Date.parse(timestamp)) / DAY_MS);
}

export function computeApiaryStats(records: ApiaryRecords, now: Date): ApiaryStats {
  const active = activeHivesOf(records.hives);
  const latest = latestInspectionByHive(records.inspections);
  const inspectedRecently = active.filter((hive) => {
    const inspection = latest.get(hive.id);
    return (
      inspection !== undefined && daysSince(inspection.inspectedAt, now) < RECENT_INSPECTION_DAYS
    );
  }).length;

  const withdrawals = activeWithdrawalsByHive(records.treatments, calendarDateOf(now));
  const rates = latestVarroaRateByHive(records.inspections);
  const activeRates = active.flatMap((hive) => {
    const rate = rates.get(hive.id);
    return rate === undefined ? [] : [rate];
  });

  const hiveIds = new Set(records.hives.map((hive) => hive.id));
  const year = String(now.getFullYear());
  const seasonHoneyKg = records.harvests
    .filter((h) => hiveIds.has(h.hiveId) && h.harvestedOn.startsWith(`${year}-`))
    .reduce((sum, h) => sum + (h.weightKg ?? 0), 0);

  return {
    totalHives: records.hives.length,
    activeHives: active.length,
    inspectedRecently,
    notInspectedRecently: active.length - inspectedRecently,
    inWithdrawal: active.filter((hive) => withdrawals.has(hive.id)).length,
    seasonHoneyKg: round1(seasonHoneyKg),
    averageVarroaPercent:
      activeRates.length === 0
        ? null
        : round1(activeRates.reduce((sum, rate) => sum + rate, 0) / activeRates.length),
  };
}
