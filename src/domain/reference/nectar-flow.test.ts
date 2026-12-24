import {
  type NectarFlow,
  nectarFlowAppliesTo,
  nectarFlowMonths,
  nectarFlowSchema,
} from './nectar-flow';

const flow: NectarFlow = {
  name: 'Kestane',
  scientificName: 'Castanea sativa',
  resourceType: 'nectar',
  profileCodes: ['karadeniz_bati', 'karadeniz_dogu'],
  provinces: ['İstanbul', 'Çanakkale'],
  startMonth: 6,
  endMonth: 7,
  importance: 'high',
  honeyType: 'kestane balı',
  sources: ['SIRALI'],
  reviewStatus: 'verified',
};

describe('nectarFlowSchema', () => {
  it('geçerli akışı kabul eder', () => {
    expect(nectarFlowSchema.parse(flow)).toEqual(flow);
  });

  it('yeri olmayan akışı, bilinmeyen kaynak türünü ve geçersiz profil kodunu reddeder', () => {
    expect(nectarFlowSchema.safeParse({ ...flow, profileCodes: [], provinces: [] }).success).toBe(
      false,
    );
    expect(nectarFlowSchema.safeParse({ ...flow, resourceType: 'salgi' }).success).toBe(false);
    expect(nectarFlowSchema.safeParse({ ...flow, profileCodes: ['Karadeniz'] }).success).toBe(
      false,
    );
  });
});

describe('nectarFlowMonths', () => {
  it('başlangıçtan bitişe ayları verir, yıl sonunu aşabilir', () => {
    expect(nectarFlowMonths(flow)).toEqual([6, 7]);
    expect(nectarFlowMonths({ startMonth: 8, endMonth: 11 })).toEqual([8, 9, 10, 11]);
    expect(nectarFlowMonths({ startMonth: 12, endMonth: 2 })).toEqual([12, 1, 2]);
  });

  it('bir ucu bilinmiyorsa boş liste verir (tahmin yok)', () => {
    expect(nectarFlowMonths({ startMonth: null, endMonth: 6 })).toEqual([]);
    expect(nectarFlowMonths({ startMonth: 4, endMonth: null })).toEqual([]);
  });
});

describe('nectarFlowAppliesTo', () => {
  it('arılığın profili ya da ili akımın yerlerindense geçerlidir', () => {
    expect(nectarFlowAppliesTo(flow, { profileCode: 'karadeniz_dogu', province: null })).toBe(true);
    expect(nectarFlowAppliesTo(flow, { profileCode: 'ege', province: 'çanakkale' })).toBe(true);
    expect(nectarFlowAppliesTo(flow, { profileCode: null, province: ' İstanbul ' })).toBe(true);
  });

  it('ne profil ne il tutuyorsa geçerli değildir', () => {
    expect(nectarFlowAppliesTo(flow, { profileCode: 'ege', province: 'İzmir' })).toBe(false);
    expect(nectarFlowAppliesTo(flow, { profileCode: 'ege', province: null })).toBe(false);
    expect(nectarFlowAppliesTo(flow, { profileCode: null, province: null })).toBe(false);
  });
});
