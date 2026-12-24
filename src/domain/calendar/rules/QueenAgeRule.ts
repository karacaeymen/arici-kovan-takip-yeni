import type { MonthRange } from '../../reference/reference-fields';
import type { Rule } from '../Rule';
import { isWithinLead, seasonCalendar, shiftMonth, upcomingWindow } from '../season';

// Kraliçe değişimi (TODO.md T4.5). Şu anki kraliçesi (`HiveRuleContext.queen`)
// `QUEEN_REPLACEMENT_AGE_YEARS` (2) yaşına gelen kovanlara kraliçenin yenilenmesini önerir.
// Kraliçe aktif mevsimde değiştirilir, kışın değil: pencere mevsimin ilk ayının (`seasonStartMonth`)
// ilk gününden sonbahar bakımından (`autumnCareStartMonth`) önceki ayın son gününe kadardır ve
// `LEAD_DAYS` gün önce görünür. Aylar arılığın iklim profilinden; profil yoksa ya da ay boşsa
// `season.ts`'in ülke geneli ya da türetilmiş değerinden (ör. Nisan–Ağustos).
//
// - Yaş pencerenin yılına göre hesaplanır (`yıl − doğum yılı`): pencere öncesindeki öneri günlerinde
//   (ör. Aralık'ta ertesi yılın penceresi) yaş, değişimin yapılacağı yıla göredir ve dönem boyunca
//   değişmez.
// - Öncelik: tam 2 yaşta düşük, 3 ve üstünde normal.
// - Kraliçesi olmayan kovan (kraliçe takibi kuralının işi) ve doğum yılı bilinmeyen kraliçe atlanır.
// - `period`: `<pencerenin yılı>-<kraliçenin kimliği>`; yeni kraliçe yeni öneri açar.

export const QUEEN_REPLACEMENT_AGE_YEARS = 2;

export const queenAgeRule: Rule = {
  id: 'queen-replacement',
  kind: 'queen',
  evaluate(context) {
    const season = seasonCalendar(context.reference.climateProfile?.data ?? null);
    const range: MonthRange = {
      from: season.seasonStartMonth,
      to: shiftMonth(season.autumnCareStartMonth, -1),
    };
    const window = upcomingWindow(context.today, range);
    if (!isWithinLead(context.today, window)) return [];

    return context.hives.flatMap(({ hive, queen }) => {
      if (!queen || queen.birthYear === null) return [];
      const age = window.year - queen.birthYear;
      if (age < QUEEN_REPLACEMENT_AGE_YEARS) return [];
      return [
        {
          hiveId: hive.id,
          period: `${window.year}-${queen.id}`,
          dueOn: window.dueOn,
          windowEndsOn: window.windowEndsOn,
          priority: age > QUEEN_REPLACEMENT_AGE_YEARS ? 'normal' : 'low',
          title: {
            key: 'calendar.rules.queenReplacement.title',
            params: { hiveNumber: hive.number },
          },
          reason: {
            key: 'calendar.rules.queenReplacement.age',
            params: { birthYear: queen.birthYear, age },
          },
        },
      ];
    });
  },
};
