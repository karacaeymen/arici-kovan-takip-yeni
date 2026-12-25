import type { Clock } from '../../lib/clock';
import type { Apiary } from '../entities/apiary';
import type { Feeding } from '../entities/feeding';
import type { Harvest } from '../entities/harvest';
import type { Hive } from '../entities/hive';
import type { Inspection } from '../entities/inspection';
import type { Queen } from '../entities/queen';
import type { Treatment } from '../entities/treatment';
import type { ClimateProfile } from '../reference/climate-profile';
import type { NectarFlow } from '../reference/nectar-flow';
import type { TreatmentProduct as TreatmentProductContent } from '../reference/treatment-product';
import type { WeatherSignals } from '../weather/weather-signals';
import {
  type CalendarDate,
  calendarDateOf,
  compareCalendarDates,
  compareTimestamps,
  type Timestamp,
} from '../shared/timestamps';

// Kuralların okuduğu bağlam (TODO.md T4.4). Bağlam bir arılık içindir ve `createRuleContext` ile
// kurulur: "bugün" Clock'tan, cihazın yerel takvim günü olarak (`calendarDateOf`) okunur. Kurucu
// kayıtları kurallar için düzenler, böylece her kural aynı varsayımla çalışır:
// - Yalnızca silinmemiş, `active` kovanlar (numaraya göre) bağlama girer; takvim önerisi yalnızca
//   onlara yapılır. Kayıtlar kovanına göre gruplanır; başka arılığın ya da aktif olmayan kovanın
//   kayıtları ve silinmiş kayıtlar atılır.
// - Kayıtlar en yeni önce sıralanır (eşitlikte kimliğe göre); kaç günlük geçmişin yükleneceğine
//   çağıran servis (T4.6) karar verir.
// - Bağlamın nesneleri ve dizileri dondurulur: bir kuralın diziyi sıralaması ya da değiştirmesi
//   hata fırlatır ve diğer kuralları etkilemez. Kayıt nesneleri (kovan, denetim…) çağıranındır,
//   kopyalanmaz ve dondurulmaz; kurallar onları da yalnızca okur.

/**
 * Referans öğesi: kod ve T4.2 şemasıyla (`src/domain/reference/*`) doğrulanmış içerik. Ham
 * önbellek satırını şemadan geçirmek bağlamı kuran servisin (T4.6) işidir; şemaya uymayan öğe
 * bağlama girmez. İçerik `reviewStatus` taşır; kurallar doğrulanmamış değeri kesin bilgi gibi
 * sunmaz (`docs/icerik/README.md`).
 */
export interface ReferenceEntry<T> {
  readonly code: string;
  readonly data: T;
}
export type ClimateProfileReference = ReferenceEntry<ClimateProfile>;
export type NectarFlowReference = ReferenceEntry<NectarFlow>;
export type TreatmentProductReference = ReferenceEntry<TreatmentProductContent>;

export interface RuleReferenceData {
  /** Arılığın iklim profili (`apiary.climateProfileCode`); seçilmediyse ya da içerik inmediyse `null`. */
  readonly climateProfile: ClimateProfileReference | null;
  /** Bütün nektar akışları; arılığın bölgesine göre seçmek kuralın işidir. */
  readonly nectarFlows: readonly NectarFlowReference[];
  readonly treatmentProducts: readonly TreatmentProductReference[];
}

/** Bir kovan ve kayıtları; kayıt dizileri en yeni önce. */
export interface HiveRuleContext {
  readonly hive: Hive;
  /** Şu anki kraliçe: bitiş günü boş, en son verilen kayıt; yoksa `null`. */
  readonly queen: Queen | null;
  /** Kraliçe geçmişi, en son verilen önce. */
  readonly queens: readonly Queen[];
  readonly inspections: readonly Inspection[];
  readonly treatments: readonly Treatment[];
  readonly feedings: readonly Feeding[];
  readonly harvests: readonly Harvest[];
}

export interface RuleContext {
  /** Bugünün takvim günü (cihazın yerel saatine göre). */
  readonly today: CalendarDate;
  readonly year: number;
  /** 1–12. */
  readonly month: number;
  /** Bağlamın kurulduğu an. */
  readonly now: Timestamp;
  readonly apiary: Apiary;
  /** Arılığın aktif kovanları, numaraya göre. */
  readonly hives: readonly HiveRuleContext[];
  readonly reference: RuleReferenceData;
  /**
   * Arılığın hava sinyalleri (T5.3), bugünden başlayarak; tahmin yoksa ya da çok eskiyse `null`.
   * Hava kuralları `null`'da öneri üretmez.
   */
  readonly weather: WeatherSignals | null;
}

/** Bağlamın ham girdisi: kayıtlar herhangi bir sırada ve işletme genelinden gelebilir. */
export interface RuleContextInput {
  apiary: Apiary;
  hives: readonly Hive[];
  inspections?: readonly Inspection[];
  treatments?: readonly Treatment[];
  feedings?: readonly Feeding[];
  harvests?: readonly Harvest[];
  queens?: readonly Queen[];
  reference?: {
    /** Bütün iklim profilleri; arılığınki koduyla seçilir. */
    climateProfiles?: readonly ClimateProfileReference[];
    nectarFlows?: readonly NectarFlowReference[];
    treatmentProducts?: readonly TreatmentProductReference[];
  };
  /** Arılığın hava sinyalleri (`WeatherSignalService.signalsFor`); verilmezse `null`. */
  weather?: WeatherSignals | null;
}

interface HiveRecord {
  id: string;
  hiveId: string;
  deletedAt: Timestamp | null;
}

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** En yeni önce: `compare(a, b)` küçükten büyüğe karşılaştırır, sonuç tersine çevrilir. */
function newestFirst<T extends { id: string }, V>(
  pick: (item: T) => V,
  compare: (a: V, b: V) => number,
): (a: T, b: T) => number {
  return (a, b) => compare(pick(b), pick(a)) || byId(a, b);
}

function groupByHive<T extends HiveRecord>(
  records: readonly T[] | undefined,
  hiveIds: ReadonlySet<string>,
  order: (a: T, b: T) => number,
): Map<string, readonly T[]> {
  const groups = new Map<string, T[]>();
  for (const record of records ?? []) {
    if (record.deletedAt !== null || !hiveIds.has(record.hiveId)) continue;
    const group = groups.get(record.hiveId);
    if (group) group.push(record);
    else groups.set(record.hiveId, [record]);
  }
  for (const group of groups.values()) Object.freeze(group.sort(order));
  return groups;
}

const EMPTY: readonly never[] = Object.freeze([]);

/** Kuralların bağlamını kurar; `clock` yalnızca bir kez okunur. */
export function createRuleContext(input: RuleContextInput, clock: Clock): RuleContext {
  const nowDate = clock.now();
  const today = calendarDateOf(nowDate);
  const { apiary } = input;

  const hives = input.hives
    .filter((hive) => hive.deletedAt === null && hive.status === 'active')
    .filter((hive) => hive.apiaryId === apiary.id)
    .sort((a, b) => a.number - b.number || byId(a, b));
  const hiveIds = new Set(hives.map((hive) => hive.id));

  const inspections = groupByHive(
    input.inspections,
    hiveIds,
    newestFirst((i) => i.inspectedAt, compareTimestamps),
  );
  const treatments = groupByHive(
    input.treatments,
    hiveIds,
    newestFirst((t) => t.startedOn, compareCalendarDates),
  );
  const feedings = groupByHive(
    input.feedings,
    hiveIds,
    newestFirst((f) => f.fedOn, compareCalendarDates),
  );
  const harvests = groupByHive(
    input.harvests,
    hiveIds,
    newestFirst((h) => h.harvestedOn, compareCalendarDates),
  );
  const queens = groupByHive(
    input.queens,
    hiveIds,
    newestFirst((q) => q.introducedOn, compareCalendarDates),
  );

  const hiveContexts = hives.map((hive): HiveRuleContext => {
    const history = queens.get(hive.id) ?? EMPTY;
    return Object.freeze({
      hive,
      queen: history.find((queen) => queen.endedOn === null) ?? null,
      queens: history,
      inspections: inspections.get(hive.id) ?? EMPTY,
      treatments: treatments.get(hive.id) ?? EMPTY,
      feedings: feedings.get(hive.id) ?? EMPTY,
      harvests: harvests.get(hive.id) ?? EMPTY,
    });
  });

  const reference = input.reference ?? {};
  const profileCode = apiary.climateProfileCode;
  return Object.freeze({
    today,
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)),
    now: nowDate.toISOString(),
    apiary,
    hives: Object.freeze(hiveContexts),
    reference: Object.freeze({
      climateProfile:
        profileCode === null
          ? null
          : (reference.climateProfiles?.find((profile) => profile.code === profileCode) ?? null),
      nectarFlows: Object.freeze([...(reference.nectarFlows ?? [])]),
      treatmentProducts: Object.freeze([...(reference.treatmentProducts ?? [])]),
    }),
    weather: input.weather ?? null,
  });
}
