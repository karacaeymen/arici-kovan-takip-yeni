import type { Rule } from '../Rule';

import { autumnFeedingRule } from './AutumnFeedingRule';
import { autumnTreatmentRule } from './AutumnTreatmentRule';
import { harvestRule } from './HarvestRule';
import { inspectionIntervalRule } from './InspectionIntervalRule';
import { nectarFlowRule } from './NectarFlowRule';
import { queenAgeRule } from './QueenAgeRule';
import { queenlessRule } from './QueenlessRule';
import { springCheckRule } from './SpringCheckRule';
import { springFeedingRule } from './SpringFeedingRule';
import { swarmPreventionRule } from './SwarmPreventionRule';
import { treatmentFollowUpRule } from './TreatmentFollowUpRule';
import { varroaTreatmentRule } from './VarroaTreatmentRule';
import { winteringRule } from './WinteringRule';

// Kural kaydı (TODO.md T4.4–T4.5). Motor yalnızca buradaki kuralları çalıştırır: kural eklemek ya
// da çıkarmak yalnızca bu listeyi değiştirir; motor ve diğer kurallar değişmez (Open/Closed).
// Her kural `rules/<Ad>Rule.ts` dosyasındadır ve yanında `<Ad>Rule.test.ts` testi vardır.
// Sıra sonucu etkilemez; motor önerileri kendisi sıralar.
// Kural kimliği görevlere yazılır: yayımlanmış bir kuralın kimliği değiştirilmez, kaldırılan
// kuralın kimliği başka bir kurala verilmez.

export const ruleRegistry: readonly Rule[] = Object.freeze([
  // Mevsim (arılık geneli, iklim profilinden)
  springCheckRule,
  springFeedingRule,
  nectarFlowRule,
  autumnFeedingRule,
  winteringRule,
  // Kovan sağlığı
  inspectionIntervalRule,
  varroaTreatmentRule,
  queenlessRule,
  queenAgeRule,
  // İlaç, hasat, oğul
  treatmentFollowUpRule,
  autumnTreatmentRule,
  harvestRule,
  swarmPreventionRule,
]);
