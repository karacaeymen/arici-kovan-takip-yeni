import { createRepositories } from '../../data/repositories';
import { hiveQrPayload } from '../../domain/hive/qr-payload';
import { createFixedClock } from '../../lib/clock';
import { IDS } from '../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../test-utils/test-database';

import { createDeepLinkRoutingService } from './DeepLinkRoutingService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const QR = hiveQrPayload(IDS.hive);
const NOT_FOUND = { ok: false, error: 'not_found' };

function setup({
  hiveBusinessId = IDS.business as string,
  ownerId = IDS.user as string | null,
} = {}) {
  const repos = createRepositories(createTestDatabase(), createFixedClock('2026-12-23T09:00:00Z'));
  repos.businesses.create({ id: IDS.business, ownerId: IDS.user, name: 'Yayla' });
  repos.hives.create({
    id: IDS.hive,
    businessId: hiveBusinessId,
    apiaryId: IDS.apiary,
    number: 12,
    name: null,
    status: 'active',
    notes: null,
  });
  const service = createDeepLinkRoutingService({ ...repos, getOwnerId: () => ownerId });
  return { repos, service };
}

describe('DeepLinkRoutingService.resolveQr', () => {
  it('kendi kovanının etiketini kovan ekranına çözer', () => {
    expect(setup().service.resolveQr(QR)).toEqual({
      ok: true,
      route: { pathname: '/hives/[id]/queen', params: { id: IDS.hive } },
    });
  });

  it('uygulamaya ait olmayan QR için "unknown" döner', () => {
    expect(setup().service.resolveQr('https://example.com')).toEqual({
      ok: false,
      error: 'unknown',
    });
  });

  it('kayıtlarda olmayan ya da silinmiş kovan için "not_found" döner', () => {
    const { repos, service } = setup();
    expect(service.resolveQr(hiveQrPayload(IDS.record))).toEqual(NOT_FOUND);
    repos.hives.remove(IDS.hive);
    expect(service.resolveQr(QR)).toEqual(NOT_FOUND);
  });

  it('başka işletmenin kovanını ve oturumsuz okumayı açmaz', () => {
    expect(setup({ hiveBusinessId: IDS.record }).service.resolveQr(QR)).toEqual(NOT_FOUND);
    expect(setup({ ownerId: null }).service.resolveQr(QR)).toEqual(NOT_FOUND);
  });
});
