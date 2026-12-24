import type { RecommendationDraft } from '../domain/calendar/Recommendation';
import type { Rule } from '../domain/calendar/Rule';
import {
  type ClimateProfileReference,
  createRuleContext,
  type NectarFlowReference,
  type RuleContext,
  type RuleContextInput,
  type TreatmentProductReference,
} from '../domain/calendar/RuleContext';
import type { Apiary } from '../domain/entities/apiary';
import type { Feeding } from '../domain/entities/feeding';
import type { Inspection } from '../domain/entities/inspection';
import type { Queen } from '../domain/entities/queen';
import type { ClimateProfile } from '../domain/reference/climate-profile';
import type { NectarFlow } from '../domain/reference/nectar-flow';
import type { TreatmentProduct } from '../domain/reference/treatment-product';
import { createFixedClock } from '../lib/clock';

import { dashboardInspection, hiveId } from './apiary-dashboard-mock';
import { IDS, SYNC_META } from './domain-fixtures';

// Takvim kuralı testleri için ortak kurucular (TODO.md T4.4–T4.5). Kovan, denetim, ilaçlama ve
// hasat kurucuları `apiary-dashboard-mock`'tan gelir (`hive(1)` → `hive-1` kimliği); burada
// arılık, besleme, kraliçe ve referans öğeleri eklenir. `contextAt(now, input)` bağlamı sabit
// saatle kurar; `evaluateAt(rule, now, input)` kuralı o bağlamda çalıştırır.

export {
  dashboardHarvest as harvest,
  dashboardHive as hive,
  dashboardTreatment as treatment,
  hiveId,
  varroaSample,
} from './apiary-dashboard-mock';

/**
 * Denetim; kimlik `:` içermez (`inspection-1-2027-05-10T090000Z`), böylece denetim kimliğini
 * `period` olarak kullanan kurallar `periodSchema`'yı geçer.
 */
export function inspection(
  number: number,
  inspectedAt: string,
  overrides: Partial<Inspection> = {},
): Inspection {
  return dashboardInspection(number, inspectedAt, {
    id: `inspection-${number}-${inspectedAt.replaceAll(':', '')}`,
    ...overrides,
  });
}

export const PROFILE_CODE = 'test_profil';

export function apiary(overrides: Partial<Apiary> = {}): Apiary {
  return {
    id: IDS.apiary,
    businessId: IDS.business,
    name: 'Yayla Arılığı',
    climateProfileCode: PROFILE_CODE,
    latitude: null,
    longitude: null,
    locationSource: null,
    notes: null,
    ...SYNC_META,
    ...overrides,
  };
}

export function feeding(number: number, fedOn: string, overrides: Partial<Feeding> = {}): Feeding {
  return {
    id: `feeding-${number}-${fedOn}`,
    businessId: IDS.business,
    hiveId: hiveId(number),
    fedOn,
    feedType: 'sugar_syrup',
    amount: 2,
    unit: 'l',
    notes: null,
    ...SYNC_META,
    ...overrides,
  };
}

export function queen(number: number, introducedOn: string, overrides: Partial<Queen> = {}): Queen {
  return {
    id: `queen-${number}-${introducedOn}`,
    businessId: IDS.business,
    hiveId: hiveId(number),
    birthYear: 2026,
    isMarked: true,
    origin: 'purchased',
    introducedOn,
    endedOn: null,
    endReason: null,
    notes: null,
    ...SYNC_META,
    ...overrides,
  };
}

/**
 * Bütün ayları dolu, ılıman bir profil: kritik ilkbahar 1–2, ilk denetim 3, son don 4, ana akım
 * 6–7, sonbahar bakımı 9, kışlatma 11. Testler ilgilendiği alanı `data` ile değiştirir.
 */
export function climateProfile(
  data: Partial<ClimateProfile> = {},
  code: string = PROFILE_CODE,
): ClimateProfileReference {
  return {
    code,
    data: {
      name: 'Test profili',
      regionDescription: 'Test illeri',
      koppenClasses: ['Csa'],
      criticalSpringMonths: [{ from: 1, to: 2 }],
      firstInspectionMonth: 3,
      mainFlowMonths: [{ from: 6, to: 7 }],
      autumnCareStartMonth: 9,
      winteringStartMonth: 11,
      typicalLastFrostMonth: 4,
      notes: null,
      provinces: [],
      sources: ['TEST'],
      reviewStatus: 'expert_review_required',
      ...data,
    },
  };
}

export function nectarFlow(code: string, data: Partial<NectarFlow> = {}): NectarFlowReference {
  return {
    code,
    data: {
      name: 'Kestane',
      scientificName: null,
      resourceType: 'nectar',
      profileCodes: [PROFILE_CODE],
      provinces: [],
      startMonth: 6,
      endMonth: 7,
      importance: 'high',
      honeyType: 'kestane balı',
      sources: ['TEST'],
      reviewStatus: 'verified',
      ...data,
    },
  };
}

export function treatmentProduct(
  code: string,
  data: Partial<TreatmentProduct> = {},
): TreatmentProductReference {
  return {
    code,
    data: {
      name: 'Test şeridi',
      activeIngredient: 'amitraz',
      licenseHolder: 'Test',
      licenseNumber: null,
      licenseDate: null,
      applicationMethod: 'şerit',
      doseText: null,
      treatmentDays: { min: 28, max: 42 },
      minOutdoorTempC: null,
      maxOutdoorTempC: null,
      usableWithHoneySupers: 'no',
      finishBeforeFlowDays: null,
      withdrawalDays: 0,
      withdrawalNote: null,
      prescriptionRequired: null,
      sources: ['TEST'],
      reviewStatus: 'verified',
      ...data,
    },
  };
}

/** Test profilli arılık, kovansız girdi; `overrides` alanları değiştirir. */
export function ruleInput(overrides: Partial<RuleContextInput> = {}): RuleContextInput {
  return {
    apiary: apiary(),
    hives: [],
    reference: { climateProfiles: [climateProfile()] },
    ...overrides,
  };
}

/** Bağlamı `now` anında (ISO zaman damgası) kurar. */
export function contextAt(now: string, input: Partial<RuleContextInput> = {}): RuleContext {
  return createRuleContext(ruleInput(input), createFixedClock(now));
}

/** Kuralı `now` anındaki bağlamda çalıştırır. */
export function evaluateAt(
  rule: Rule,
  now: string,
  input: Partial<RuleContextInput> = {},
): readonly RecommendationDraft[] {
  return rule.evaluate(contextAt(now, input));
}
