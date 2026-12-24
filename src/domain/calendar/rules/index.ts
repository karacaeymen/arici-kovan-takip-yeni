import type { Rule } from '../Rule';

// Kural kaydı (TODO.md T4.4–T4.5). Motor yalnızca buradaki kuralları çalıştırır: kural eklemek ya
// da çıkarmak yalnızca bu listeyi değiştirir; motor ve diğer kurallar değişmez (Open/Closed).
// Her kural `rules/<Ad>Rule.ts` dosyasındadır ve yanında `<Ad>Rule.test.ts` testi vardır.
// Sıra sonucu etkilemez; motor önerileri kendisi sıralar.
// Kural kimliği görevlere yazılır: yayımlanmış bir kuralın kimliği değiştirilmez, kaldırılan
// kuralın kimliği başka bir kurala verilmez.

export const ruleRegistry: readonly Rule[] = Object.freeze([]);
