import {
  hasVerifiedWithdrawal,
  type TreatmentProduct,
  treatmentProductSchema,
} from './treatment-product';

const product: TreatmentProduct = {
  name: 'Örnek 3,6 mg',
  activeIngredient: 'flumetrin 3,6 mg/şerit',
  licenseHolder: 'Örnek Ltd. Şti.',
  licenseNumber: '1/234',
  licenseDate: '2020-01-31',
  applicationMethod: 'kovan içi şerit',
  doseText: 'Kovana 2 şerit',
  treatmentDays: { min: 28, max: 42 },
  minOutdoorTempC: null,
  maxOutdoorTempC: null,
  usableWithHoneySupers: 'no',
  finishBeforeFlowDays: null,
  withdrawalDays: 0,
  withdrawalNote: 'Bal için arınma gerekmez.',
  prescriptionRequired: null,
  sources: ['HBS-2026'],
  reviewStatus: 'verified',
};

describe('treatmentProductSchema', () => {
  it('geçerli ürünü kabul eder; etikette olmayan değerler null olabilir', () => {
    expect(treatmentProductSchema.parse(product)).toEqual(product);
    const listed: TreatmentProduct = {
      ...product,
      licenseNumber: null,
      licenseDate: null,
      doseText: null,
      treatmentDays: null,
      usableWithHoneySupers: null,
      withdrawalDays: null,
      withdrawalNote: null,
    };
    expect(treatmentProductSchema.parse(listed)).toEqual(listed);
  });

  it('ilaçlama formunun beklediği arınma süresi aralığını (0–365 tam gün) zorlar', () => {
    for (const withdrawalDays of [-1, 366, 2.5, '30']) {
      expect(treatmentProductSchema.safeParse({ ...product, withdrawalDays }).success).toBe(false);
    }
  });

  it('ters gün aralığını, geçersiz tarihi ve adsız ürünü reddeder', () => {
    expect(
      treatmentProductSchema.safeParse({ ...product, treatmentDays: { min: 42, max: 28 } }).success,
    ).toBe(false);
    expect(
      treatmentProductSchema.safeParse({ ...product, licenseDate: '23.11.1995' }).success,
    ).toBe(false);
    expect(treatmentProductSchema.safeParse({ ...product, name: '' }).success).toBe(false);
  });
});

describe('hasVerifiedWithdrawal', () => {
  it('arınma süresi yazılı ve satır doğrulanmışsa öneri yapılabilir', () => {
    expect(hasVerifiedWithdrawal(product)).toBe(true);
  });

  it('süre yoksa ya da kaynak ikincil / uzman onayı bekliyorsa yapılamaz', () => {
    expect(hasVerifiedWithdrawal({ ...product, withdrawalDays: null })).toBe(false);
    expect(hasVerifiedWithdrawal({ withdrawalDays: 30, reviewStatus: 'secondary' })).toBe(false);
    expect(
      hasVerifiedWithdrawal({ withdrawalDays: 0, reviewStatus: 'expert_review_required' }),
    ).toBe(false);
  });
});
