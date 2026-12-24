import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  climateProfile,
  evaluateAt,
  hive,
  nectarFlow,
  ruleInput,
} from '../../../test-utils/rule-fixtures';
import type { NectarFlowReference } from '../RuleContext';
import { recommendationDraftSchema } from '../Recommendation';
import { createRuleEngine } from '../RuleEngine';

import { nectarFlowRule } from './NectarFlowRule';

// Test akımı: kestane, Haziran'da başlar (hazırlık penceresi 1–31 Mayıs, 17 Nisan'dan görünür).
const NOW = '2027-05-10T12:00:00Z';
const KESTANE = nectarFlow('kestane_karadeniz');
const withFlows = (...nectarFlows: NectarFlowReference[]) => ({
  hives: [hive(1), hive(2)],
  reference: { climateProfiles: [climateProfile()], nectarFlows },
});
const INPUT = withFlows(KESTANE);

describe('nectarFlowRule', () => {
  it('önemli akım başlamadan önceki ay hazırlık önerir', () => {
    expect(evaluateAt(nectarFlowRule, NOW, INPUT)).toEqual([
      {
        hiveId: null,
        period: '2027-kestane_karadeniz',
        dueOn: '2027-05-01',
        windowEndsOn: '2027-05-31',
        priority: 'normal',
        title: { key: 'calendar.rules.nectarFlow.title', params: { flow: 'Kestane' } },
        reason: {
          key: 'calendar.rules.nectarFlow.verifiedHoney',
          params: { flow: 'Kestane', startsOn: '2027-06-01', honeyType: 'kestane balı' },
        },
      },
    ]);
  });

  it('önceki ayın 14 gün öncesinden akım başlayana kadar görünür', () => {
    expect(evaluateAt(nectarFlowRule, '2027-04-16T12:00:00Z', INPUT)).toEqual([]);
    expect(evaluateAt(nectarFlowRule, '2027-04-17T12:00:00Z', INPUT)).toHaveLength(1);
    expect(evaluateAt(nectarFlowRule, '2027-05-31T12:00:00Z', INPUT)).toHaveLength(1);
    expect(evaluateAt(nectarFlowRule, '2027-06-01T12:00:00Z', INPUT)).toEqual([]);
    expect(evaluateAt(nectarFlowRule, '2027-07-15T12:00:00Z', INPUT)).toEqual([]);
  });

  it('zamanı uzman onaylı değilse düşük öncelikle ve uyarıyla önerir', () => {
    const flow = nectarFlow('kir_yoncasi', {
      name: 'Kır yoncası',
      honeyType: null,
      reviewStatus: 'expert_review_required',
    });
    expect(evaluateAt(nectarFlowRule, NOW, withFlows(flow))).toEqual([
      expect.objectContaining({
        priority: 'low',
        reason: {
          key: 'calendar.rules.nectarFlow.unverified',
          params: { flow: 'Kır yoncası', startsOn: '2027-06-01' },
        },
      }),
    ]);
    const secondary = nectarFlow('kestane_marmara', { reviewStatus: 'secondary' });
    expect(evaluateAt(nectarFlowRule, NOW, withFlows(secondary))).toEqual([
      expect.objectContaining({ priority: 'low' }),
    ]);
  });

  it('bal tipi yoksa bal tipsiz gerekçeyi kullanır; salgı akımı da önerilir', () => {
    const flow = nectarFlow('cam_salgi', {
      name: 'Çam',
      resourceType: 'honeydew',
      honeyType: null,
    });
    expect(evaluateAt(nectarFlowRule, NOW, withFlows(flow))).toEqual([
      expect.objectContaining({
        reason: {
          key: 'calendar.rules.nectarFlow.verified',
          params: { flow: 'Çam', startsOn: '2027-06-01' },
        },
      }),
    ]);
  });

  it('önemi yüksek olmayan, ayı bilinmeyen, polen ya da başka bölgenin akımını önermez', () => {
    const skipped = [
      nectarFlow('pamuk', { importance: 'medium' }),
      nectarFlow('puren', { importance: null }),
      nectarFlow('akasya', { startMonth: null, endMonth: null }),
      nectarFlow('taflan', { resourceType: 'pollen' }),
      nectarFlow('kestane_ege', { profileCodes: ['ege'] }),
      nectarFlow('ihlamur', { profileCodes: [], provinces: ['Zonguldak'] }),
    ];
    expect(evaluateAt(nectarFlowRule, NOW, withFlows(...skipped))).toEqual([]);
  });

  it('her akım ayrı öneridir', () => {
    const input = withFlows(KESTANE, nectarFlow('ihlamur', { name: 'Ihlamur', honeyType: null }));
    expect(evaluateAt(nectarFlowRule, NOW, input).map((d) => d.period)).toEqual([
      '2027-kestane_karadeniz',
      '2027-ihlamur',
    ]);
  });

  it('Ocak’ta başlayan akımın hazırlığı önceki yılın Aralık’ındadır', () => {
    const input = withFlows(nectarFlow('kis_akimi', { startMonth: 1, endMonth: 2 }));
    expect(evaluateAt(nectarFlowRule, '2027-11-16T12:00:00Z', input)).toEqual([]);
    expect(evaluateAt(nectarFlowRule, '2027-11-17T12:00:00Z', input)).toEqual([
      expect.objectContaining({
        period: '2028-kis_akimi',
        dueOn: '2027-12-01',
        windowEndsOn: '2027-12-31',
        reason: expect.objectContaining({
          params: expect.objectContaining({ startsOn: '2028-01-01' }),
        }),
      }),
    ]);
    expect(evaluateAt(nectarFlowRule, '2028-01-01T12:00:00Z', input)).toEqual([]);
  });

  it('dönem günden güne değişmez; aynı tekilleştirme anahtarını verir', () => {
    const input = ruleInput(INPUT);
    const keys = ['2027-04-20T12:00:00Z', '2027-05-30T12:00:00Z'].map(
      (now) =>
        createRuleEngine([nectarFlowRule], createFixedClock(now))
          .run(input)
          .recommendations.map((r) => r.dedupKey)[0],
    );
    expect(keys[0]).toBeDefined();
    expect(keys[0]).toBe(keys[1]);
  });

  it('iklim profili yoksa ya da içeriği inmediyse önermez', () => {
    const noProfile = { ...INPUT, apiary: apiary({ climateProfileCode: null }) };
    expect(evaluateAt(nectarFlowRule, NOW, noProfile)).toEqual([]);
    const notDownloaded = { ...INPUT, reference: { nectarFlows: [KESTANE] } };
    expect(evaluateAt(nectarFlowRule, NOW, notDownloaded)).toEqual([]);
  });

  it('aktif kovan yoksa önermez', () => {
    expect(evaluateAt(nectarFlowRule, NOW, { ...INPUT, hives: [] })).toEqual([]);
  });

  it('kovansız ve referanssız bağlamda boş döner', () => {
    const empty = { apiary: apiary({ climateProfileCode: null }), reference: {} };
    expect(evaluateAt(nectarFlowRule, NOW, empty)).toEqual([]);
  });

  it('taslaklar şemaya uyar ve motorda hatasız çalışır', () => {
    for (const draft of evaluateAt(nectarFlowRule, NOW, INPUT)) {
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
    }
    const result = createRuleEngine([nectarFlowRule], createFixedClock(NOW)).run(ruleInput(INPUT));
    expect(result.failures).toEqual([]);
    expect(result.recommendations).toEqual([
      expect.objectContaining({ ruleId: 'nectar-flow-prep', kind: 'general' }),
    ]);
  });
});
