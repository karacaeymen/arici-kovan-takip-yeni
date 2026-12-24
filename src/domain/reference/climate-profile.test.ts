import {
  type ClimateProfile,
  climateProfileSchema,
  findProfileForProvince,
} from './climate-profile';

const province = (plate: string, name: string): ClimateProfile['provinces'][number] => ({
  plate,
  name,
  sources: ['WIKI-ILLER'],
  reviewStatus: 'secondary',
});

const profile: ClimateProfile = {
  name: 'Doğu Karadeniz',
  regionDescription: 'Ordu, Rize',
  koppenClasses: ['Cfa', 'Dsb'],
  criticalSpringMonths: [{ from: 1, to: 3 }],
  firstInspectionMonth: null,
  mainFlowMonths: [{ from: 6, to: 7 }],
  autumnCareStartMonth: 9,
  winteringStartMonth: null,
  typicalLastFrostMonth: null,
  notes: null,
  provinces: [province('52', 'Ordu'), province('53', 'Rize')],
  sources: ['SIRALI'],
  reviewStatus: 'expert_review_required',
};

describe('climateProfileSchema', () => {
  it('geçerli profili kabul eder', () => {
    expect(climateProfileSchema.parse(profile)).toEqual(profile);
  });

  it('ay dışı değeri, geçersiz plakayı ve bilinmeyen inceleme durumunu reddeder', () => {
    expect(climateProfileSchema.safeParse({ ...profile, autumnCareStartMonth: 13 }).success).toBe(
      false,
    );
    expect(
      climateProfileSchema.safeParse({ ...profile, mainFlowMonths: [{ from: 0, to: 2 }] }).success,
    ).toBe(false);
    expect(
      climateProfileSchema.safeParse({ ...profile, provinces: [province('82', 'Yok')] }).success,
    ).toBe(false);
    expect(climateProfileSchema.safeParse({ ...profile, reviewStatus: 'onayli' }).success).toBe(
      false,
    );
  });
});

describe('findProfileForProvince', () => {
  const profiles = [
    { code: 'karadeniz_dogu', data: profile },
    { code: 'ege', data: { ...profile, provinces: [province('35', 'İzmir')] } },
  ];

  it('ili adıyla (büyük/küçük harf fark etmez) ya da plakasıyla bulur', () => {
    expect(findProfileForProvince(profiles, 'Rize')?.code).toBe('karadeniz_dogu');
    expect(findProfileForProvince(profiles, ' izmir ')?.code).toBe('ege');
    expect(findProfileForProvince(profiles, 'İZMİR')?.code).toBe('ege');
    expect(findProfileForProvince(profiles, '52')?.code).toBe('karadeniz_dogu');
  });

  it('bulamazsa null verir', () => {
    expect(findProfileForProvince(profiles, 'Van')).toBeNull();
    expect(findProfileForProvince([], 'Rize')).toBeNull();
  });
});
