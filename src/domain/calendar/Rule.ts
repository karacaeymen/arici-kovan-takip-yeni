import type { RecommendationDraft, RecommendationKind } from './Recommendation';
import type { RuleContext } from './RuleContext';

/**
 * Takvim kuralı (TODO.md T4.4–T4.5). Her kural `rules/<Ad>Rule.ts` dosyasındadır ve
 * `rules/index.ts`'teki kayda eklenerek çalışır; motor kuralları tanımaz, yalnızca bu arayüzü bilir.
 *
 * `evaluate` saftır: yalnızca bağlamı okur, bağlamı değiştirmez; saat (`new Date()`), rastgelelik
 * ya da dış kaynak kullanmaz, "bugün" bağlamdan (`context.today`) okunur. Aynı bağlam her zaman
 * aynı taslakları verir. Öneri yoksa boş dizi döner; hata fırlatan ya da geçersiz taslak döndüren
 * kural motoru durdurmaz, hatası `failures`'a yazılır.
 *
 * Taslağın `period`'u önerinin ait olduğu dönem ya da olaydır ve tekilleştirme anahtarına girer:
 * aynı olay her gün aynı `period`'u vermelidir, yoksa her çalıştırmada yeni görev açılır.
 */
export interface Rule {
  /** Kalıcı kimlik (`ruleIdSchema`); görevlere yazılır, yayımlandıktan sonra değişmez. */
  readonly id: string;
  /** Kuralın önerilerinin konusu; motor her öneriye ekler. */
  readonly kind: RecommendationKind;
  evaluate(context: RuleContext): readonly RecommendationDraft[];
}
