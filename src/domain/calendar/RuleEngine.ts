import type { Clock } from '../../lib/clock';
import type { CalendarDate } from '../shared/timestamps';

import {
  buildDedupKey,
  compareRecommendations,
  type Recommendation,
  recommendationDraftSchema,
  recommendationKindSchema,
  ruleIdSchema,
} from './Recommendation';
import type { Rule } from './Rule';
import { createRuleContext, type RuleContext, type RuleContextInput } from './RuleContext';

// Kural motoru (TODO.md T4.4). Motor kuralları tanımaz: kendisine verilen listedeki (uygulamada
// `rules/index.ts` kaydı) her kuralı aynı bağlamla çalıştırır. Kural eklemek ya da çıkarmak
// yalnızca kaydı değiştirir.
// - Hata yalıtılır: fırlatan kuralın hatası ve geçersiz taslaklar `failures`'a yazılır, diğer
//   kurallar ve aynı kuralın geçerli taslakları etkilenmez. Hataları raporlamak çağıran servisin
//   işidir (T4.6, `reportError`).
// - Taslak zod ile doğrulanır; kovan arılığın aktif kovanlarından olmalıdır.
// - Sonuç sıralıdır (önerilen gün, öncelik, tekilleştirme anahtarı) ve aynı tekilleştirme
//   anahtarından yalnızca ilki (en erken, en öncelikli) kalır.
// Motor saftır: aynı kurallar, aynı bağlam (aynı saat ve kayıtlar) her zaman aynı sonucu verir.

export type RuleFailure =
  | { ruleId: string; reason: 'threw'; error: unknown }
  | {
      ruleId: string;
      reason: 'invalidOutput';
      /** Geçersiz taslağın sırası; kural dizi döndürmediyse `null`. */
      index: number | null;
      /** `alan: ileti` biçiminde doğrulama hataları. */
      issues: string[];
    };

export interface RuleEngineResult {
  today: CalendarDate;
  recommendations: Recommendation[];
  failures: RuleFailure[];
}

export interface RuleEngine {
  readonly ruleIds: readonly string[];
  /** Bağlamı saatin şu anki değeriyle kurar ve kuralları çalıştırır. */
  run(input: RuleContextInput): RuleEngineResult;
}

/** Kayıt hatası (geçersiz ya da tekrarlanan kimlik, geçersiz tür) programlama hatasıdır; fırlatır. */
export function assertValidRules(rules: readonly Rule[]): void {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const rule of rules) {
    if (!ruleIdSchema.safeParse(rule.id).success) problems.push(`geçersiz kimlik "${rule.id}"`);
    else if (seen.has(rule.id)) problems.push(`tekrarlanan kimlik "${rule.id}"`);
    if (!recommendationKindSchema.safeParse(rule.kind).success) {
      problems.push(`"${rule.id}" kuralının türü geçersiz`);
    }
    seen.add(rule.id);
  }
  if (problems.length > 0) throw new Error(`Kural kaydı geçersiz: ${problems.join('; ')}`);
}

interface RuleOutput {
  recommendations: Recommendation[];
  failures: RuleFailure[];
}

function runRule(rule: Rule, context: RuleContext, hiveIds: ReadonlySet<string>): RuleOutput {
  let drafts: unknown;
  try {
    drafts = rule.evaluate(context);
  } catch (error) {
    return { recommendations: [], failures: [{ ruleId: rule.id, reason: 'threw', error }] };
  }
  const invalid = (index: number | null, issues: string[]): RuleFailure => ({
    ruleId: rule.id,
    reason: 'invalidOutput',
    index,
    issues,
  });
  if (!Array.isArray(drafts)) {
    return { recommendations: [], failures: [invalid(null, ['Kural dizi döndürmedi'])] };
  }

  const output: RuleOutput = { recommendations: [], failures: [] };
  drafts.forEach((draft: unknown, index) => {
    const parsed = recommendationDraftSchema.safeParse(draft);
    if (!parsed.success) {
      const issues = parsed.error.issues.map(
        (issue) => `${issue.path.join('.') || '(taslak)'}: ${issue.message}`,
      );
      output.failures.push(invalid(index, issues));
      return;
    }
    const { hiveId, period } = parsed.data;
    if (hiveId !== null && !hiveIds.has(hiveId)) {
      output.failures.push(invalid(index, ['hiveId: Kovan arılığın aktif kovanlarından değil']));
      return;
    }
    const apiaryId = context.apiary.id;
    output.recommendations.push({
      ...parsed.data,
      ruleId: rule.id,
      kind: rule.kind,
      apiaryId,
      dedupKey: buildDedupKey({ ruleId: rule.id, apiaryId, hiveId, period }),
    });
  });
  return output;
}

/** Kuralları hazır bir bağlamla çalıştırır (saat bağlamın kurulduğu anda okunmuştur). */
export function evaluateRules(rules: readonly Rule[], context: RuleContext): RuleEngineResult {
  assertValidRules(rules);
  const hiveIds = new Set(context.hives.map(({ hive }) => hive.id));
  const collected: Recommendation[] = [];
  const failures: RuleFailure[] = [];
  for (const rule of rules) {
    const output = runRule(rule, context, hiveIds);
    collected.push(...output.recommendations);
    failures.push(...output.failures);
  }

  const seen = new Set<string>();
  const recommendations = collected.sort(compareRecommendations).filter(({ dedupKey }) => {
    if (seen.has(dedupKey)) return false;
    seen.add(dedupKey);
    return true;
  });
  return { today: context.today, recommendations, failures };
}

/** Motoru kurar; kayıt burada bir kez doğrulanır. Saat her `run` çağrısında yeniden okunur. */
export function createRuleEngine(rules: readonly Rule[], clock: Clock): RuleEngine {
  assertValidRules(rules);
  const registered = Object.freeze([...rules]);
  return {
    ruleIds: Object.freeze(registered.map((rule) => rule.id)),
    run: (input) => evaluateRules(registered, createRuleContext(input, clock)),
  };
}
