import { setErrorReporter } from '../../../lib/observability/report';
import { IDS } from '../../../test-utils/domain-fixtures';
import { HIVE_IDS } from '../../../test-utils/sync-fixtures';
import {
  createDevice,
  createFakeSyncServer,
  scenarioApiary,
  scenarioBusiness,
  scenarioHive,
  snapshotOf,
} from '../../../test-utils/sync-scenario';
import { LOCAL_CHANGE_DELAY_MS } from '../SyncCoordinator';

// T7.2 senaryosu: sahada uçak modunda (ya da çekmeyen yerde) çalışıp sonra bağlantıya kavuşmak.
// Bkz. docs/test-plans/offline.md, A bölümü.

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const reported: unknown[] = [];
beforeAll(() => setErrorReporter((error) => reported.push(error)));
afterAll(() => setErrorReporter(undefined));
beforeEach(() => {
  reported.length = 0;
});

describe('uçak modu', () => {
  it('çevrimdışı yapılan her şey ağ gelince kayıpsız gider; her kaydın yalnızca son hali gönderilir', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server);
    await phone.setOnline(false);
    phone.coordinator.start();

    phone.repos.businesses.create(scenarioBusiness);
    phone.repos.apiaries.create(scenarioApiary());
    HIVE_IDS.slice(0, 3).forEach((id, i) => {
      phone.repos.hives.create(scenarioHive(id, i + 1));
    });
    await phone.advance(60_000);
    phone.repos.hives.update(HIVE_IDS[0], { name: 'Ana kovan' });
    phone.repos.hives.update(HIVE_IDS[0], { notes: 'Sakin' });
    phone.repos.hives.remove(HIVE_IDS[2]);
    await phone.advance(LOCAL_CHANGE_DELAY_MS);

    expect(phone.store.getSnapshot()).toMatchObject({ status: 'offline', nextRetryAt: null });
    expect(server.requests).toEqual([]);
    // İşletme + arılık + 3 kovan: kovan başına tek girdi (son hali).
    expect(phone.pending()).toBe(5);

    await phone.setOnline(true);

    expect(phone.store.getSnapshot()).toMatchObject({ status: 'idle', failureCount: 0 });
    expect(phone.pending()).toBe(0);
    expect(server.requests).toEqual(['sync/push', 'sync/pull']);
    expect(server.row('hives', HIVE_IDS[0])).toMatchObject({ name: 'Ana kovan', notes: 'Sakin' });
    expect(server.row('hives', HIVE_IDS[2])?.deletedAt).not.toBeNull();
    expect(server.rows('apiaries')).toHaveLength(1);
    expect(snapshotOf(phone).map((hive) => hive.id)).toEqual([HIVE_IDS[0], HIVE_IDS[1]]);
    expect(reported).toEqual([]);
  });

  it('bağlantı yokken deneme yapmaz, bekleme kurmaz; uygulama öne gelince de bağlantıyı bekler', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server);
    await phone.setOnline(false);
    phone.coordinator.start();
    phone.repos.businesses.create(scenarioBusiness);

    await phone.advance(10 * 60_000);
    await phone.foreground();

    expect(server.requests).toEqual([]);
    expect(phone.pendingDelays()).toEqual([]);
    expect(phone.store.getSnapshot().status).toBe('offline');

    await phone.setOnline(true);
    expect(server.row('businesses', IDS.business)).toMatchObject({ name: 'Karaca Arıcılık' });
  });

  it('uzun çevrimdışı çalışma: partilere bölünen yüzlerce kayıt ve sayfalı pull eksiksiz tamamlanır', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server, { pushBatchSize: 40, pullPageSize: 25 });
    await phone.setOnline(false);
    phone.coordinator.start();

    phone.repos.businesses.create(scenarioBusiness);
    phone.repos.apiaries.create(scenarioApiary());
    const hives = Array.from({ length: 150 }, (_, i) =>
      scenarioHive(`0b6f2d3e-6f0a-4c1e-9d2b-${String(i).padStart(12, '0')}`, i + 1),
    );
    phone.repos.hives.createMany(hives);

    await phone.setOnline(true);

    expect(phone.store.getSnapshot().status).toBe('idle');
    expect(phone.pending()).toBe(0);
    expect(server.rows('hives')).toHaveLength(150);
    // 152 değişiklik / 40 = 4 push; 152 satır / 25 = 7 pull sayfası (son sayfa `hasMore: false`).
    expect(server.requests.filter((name) => name === 'sync/push')).toHaveLength(4);
    expect(server.requests.filter((name) => name === 'sync/pull')).toHaveLength(7);
    expect(phone.repos.syncState.get().cursor).toBe(152);
    expect(snapshotOf(phone)).toHaveLength(150);
  });

  it('sunucudan dönen kendi kaydı (Postgres zaman biçimiyle) yereli bozmaz ve yeniden kuyruğa girmez', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server);
    phone.coordinator.start();
    phone.repos.businesses.create(scenarioBusiness);
    phone.repos.apiaries.create(scenarioApiary());
    phone.repos.hives.create(scenarioHive(HIVE_IDS[0], 1));
    await phone.sync();

    const local = phone.repos.hives.getById(HIVE_IDS[0])!;
    expect(server.row('hives', HIVE_IDS[0])?.updatedAt).toBe('2026-11-01T08:00:00+00:00');
    expect(Date.parse(local.updatedAt)).toBe(
      Date.parse(server.row('hives', HIVE_IDS[0])!.updatedAt),
    );
    expect(phone.pending()).toBe(0);

    // Bir sonraki düzenleme damgayı ileri götürür ve sunucu kabul eder (eşit damga `stale` olurdu).
    phone.repos.hives.update(HIVE_IDS[0], { name: 'Yeni' });
    await phone.advance(LOCAL_CHANGE_DELAY_MS);
    expect(server.row('hives', HIVE_IDS[0])).toMatchObject({ name: 'Yeni' });
    expect(phone.pending()).toBe(0);
  });
});
