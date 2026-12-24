import { z } from 'zod';

import { calendarDateSchema, compareCalendarDates } from '../shared/timestamps';

// Kural motorunun önerisi (TODO.md T4.4). Kural bir taslak (`RecommendationDraft`) döndürür;
// motor taslağı doğrular, kuralın kimliğini ve türünü, arılığı ve tekilleştirme anahtarını
// ekleyerek öneriyi (`Recommendation`) tamamlar. Öneri görev değildir: yerel görevlerle
// uzlaştırılması (oluştur, güncelle, tekilleştir) T4.6'nın işidir.
// Metinler i18n anahtarı ve değişkenleriyle taşınır; domain çeviri yapmaz.

/** Kural kimliği: kebab-case (`spring-check`). Görevin `ruleId`'sine yazılır, yayımlandıktan sonra değişmez. */
export const ruleIdSchema = z
  .string()
  .max(50)
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/, 'Kural kimliği kebab-case olmalı');

/** Önerinin konusu; takvimde simge ve gruplama içindir. */
export const recommendationKindSchema = z.enum([
  'inspection',
  'treatment',
  'feeding',
  'harvest',
  'queen',
  'swarm',
  'wintering',
  'general',
]);

export const recommendationPrioritySchema = z.enum(['high', 'normal', 'low']);

/** Kullanıcıya görünen metin: `tr.json` anahtarı (`calendar.rules.springCheck.title`) ve değişkenleri. */
export const messageSchema = z.object({
  key: z
    .string()
    .max(150)
    .regex(/^[a-zA-Z]\w*(?:\.[a-zA-Z]\w*)+$/, 'Geçersiz çeviri anahtarı'),
  params: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
});

/**
 * Önerinin hangi döneme ya da olaya ait olduğu (`2027`, `2027-03`, `2027-W12`, bir denetimin
 * kimliği…). Aynı olay her çalıştırmada aynı değeri vermelidir: "bugün"den türetilen bir değer her
 * gün yeni bir görev açtırır.
 */
export const periodSchema = z
  .string()
  .max(50)
  .regex(/^[0-9A-Za-z_.-]+$/, 'Dönem yalnızca harf, rakam, `_`, `.` ve `-` içerir');

/** Kuralın döndürdüğü taslak. `windowEndsOn`, `reason` ve `title.params` boş bırakılabilir. */
export const recommendationDraftSchema = z
  .object({
    /** Önerinin ait olduğu kovan; `null` arılığın tamamı. Kovan bağlamdaki aktif kovanlardan olmalı. */
    hiveId: z.string().min(1).nullable(),
    period: periodSchema,
    /** Önerilen gün. */
    dueOn: calendarDateSchema,
    /** İşin yapılabileceği son gün (dahil); tek günlük öneride `null`. */
    windowEndsOn: calendarDateSchema.nullable().default(null),
    priority: recommendationPrioritySchema,
    title: messageSchema,
    /** Önerinin gerekçesi ("son varroa ölçümü %4,2"); yoksa `null`. */
    reason: messageSchema.nullable().default(null),
  })
  .superRefine((value, ctx) => {
    if (value.windowEndsOn !== null && compareCalendarDates(value.windowEndsOn, value.dueOn) < 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['windowEndsOn'],
        message: 'Pencerenin sonu önerilen günden önce olamaz',
      });
    }
  });

export type RecommendationKind = z.infer<typeof recommendationKindSchema>;
export type RecommendationPriority = z.infer<typeof recommendationPrioritySchema>;
export type RecommendationMessage = z.output<typeof messageSchema>;
/** Kuralın döndürdüğü taslak (varsayılanı olan alanlar yazılmayabilir). */
export type RecommendationDraft = z.input<typeof recommendationDraftSchema>;

/** Motorun tamamladığı öneri; alanlar görev varlığının (`Task`) alanlarıyla eşleşir. */
export interface Recommendation extends z.output<typeof recommendationDraftSchema> {
  ruleId: string;
  kind: RecommendationKind;
  apiaryId: string;
  /** Aynı önerinin tekrar üretilmesini önleyen anahtar; görevin `dedupKey`'ine yazılır. */
  dedupKey: string;
}

export interface DedupKeyParts {
  ruleId: string;
  apiaryId: string;
  hiveId: string | null;
  period: string;
}

/**
 * Tekilleştirme anahtarı: `<kural>:<kapsam>:<dönem>`; kapsam `hive:<kimlik>` ya da
 * `apiary:<kimlik>`. Kural kimliğiyle başladığı için iki kuralın anahtarı çakışmaz.
 */
export function buildDedupKey({ ruleId, apiaryId, hiveId, period }: DedupKeyParts): string {
  const scope = hiveId === null ? `apiary:${apiaryId}` : `hive:${hiveId}`;
  return `${ruleId}:${scope}:${period}`;
}

const PRIORITY_RANK: Record<RecommendationPriority, number> = { high: 0, normal: 1, low: 2 };

/** Önerilen gün, sonra öncelik (yüksek önce), sonra tekilleştirme anahtarı. */
export function compareRecommendations(
  a: Pick<Recommendation, 'dueOn' | 'priority' | 'dedupKey'>,
  b: Pick<Recommendation, 'dueOn' | 'priority' | 'dedupKey'>,
): number {
  return (
    compareCalendarDates(a.dueOn, b.dueOn) ||
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
    (a.dedupKey < b.dedupKey ? -1 : a.dedupKey > b.dedupKey ? 1 : 0)
  );
}
