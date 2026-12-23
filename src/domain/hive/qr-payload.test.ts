import { IDS } from '../../test-utils/domain-fixtures';

import { hiveQrPayload, parseQrPayload } from './qr-payload';

describe('hiveQrPayload', () => {
  it('kovanın deep link’ini mağaza şemasıyla üretir', () => {
    expect(hiveQrPayload(IDS.hive)).toBe(`aricikovantakip://hive/${IDS.hive}`);
  });

  it('geçersiz kimliği reddeder', () => {
    expect(() => hiveQrPayload('12')).toThrow();
  });
});

describe('parseQrPayload', () => {
  it('ürettiği içeriği geri çözer', () => {
    expect(parseQrPayload(hiveQrPayload(IDS.hive))).toEqual({ kind: 'hive', hiveId: IDS.hive });
  });

  it('dev ve test sürümünün şemasını, büyük harfi ve sondaki boşluk ya da eğik çizgiyi kabul eder', () => {
    const hive = { kind: 'hive', hiveId: IDS.hive };
    expect(parseQrPayload(`aricikovantakip-dev://hive/${IDS.hive}/`)).toEqual(hive);
    expect(parseQrPayload(` ARICIKOVANTAKIP-PREVIEW://hive/${IDS.hive.toUpperCase()} `)).toEqual(
      hive,
    );
  });

  it.each([
    '',
    'merhaba',
    `https://example.com/hive/${IDS.hive}`,
    `baskauygulama://hive/${IDS.hive}`,
    'aricikovantakip://hive/12',
    `aricikovantakip://apiary/${IDS.hive}`,
    `aricikovantakip://hive/${IDS.hive}/queen`,
  ])('uygulamaya ait olmayan içeriği bilinmeyen sayar: %s', (text) => {
    expect(parseQrPayload(text)).toEqual({ kind: 'unknown' });
  });
});
