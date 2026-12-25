import { setErrorReporter } from '../../../lib/observability/report';
import { IDS } from '../../../test-utils/domain-fixtures';
import { HIVE_IDS } from '../../../test-utils/sync-fixtures';
import {
  createDevice,
  createFakeSyncServer,
  type Device,
  scenarioApiary,
  scenarioBusiness,
  scenarioHive,
  snapshotOf,
} from '../../../test-utils/sync-scenario';
import { DEFAULT_BACKOFF, LOCAL_CHANGE_DELAY_MS } from '../SyncCoordinator';

// T7.2 senaryosu: zayıf ya da değişen bağlantı (istek giderken kopma, yanıt gelmeden kopma,
// senkron sürerken kayıt). Bkz. docs/test-plans/offline.md, B bölümü.

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const reported: unknown[] = [];
beforeAll(() => setErrorReporter((error) => reported.push(error)));
afterAll(() => setErrorReporter(undefined));
beforeEach(() => {
  reported.length = 0;
});

/** İşletme, arılık ve iki kovan; henüz gönderilmemiş. */
function seed(device: Device) {
  device.repos.businesses.create(scenarioBusiness);
  device.repos.apiaries.create(scenarioApiary());
  device.repos.hives.create(scenarioHive(HIVE_IDS[0], 1));
  device.repos.hives.create(scenarioHive(HIVE_IDS[1], 2));
}

describe('ağ değişimi', () => {
  it('sunucu kaydı yazdıktan sonra yanıt kaybolursa yeniden gönderim kopya üretmez', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server);
    seed(phone);
    phone.failNext('push', 'drop-response');

    await phone.sync();
    // Bağlantı var göründüğü için ağ hatası yeniden denenir (çevrimdışı sayılmaz).
    expect(phone.store.getSnapshot()).toMatchObject({ status: 'error', issue: 'network' });
    expect(phone.pending()).toBe(4);
    expect(server.rows('hives')).toHaveLength(2);

    await phone.advance(DEFAULT_BACKOFF.baseMs);

    expect(phone.store.getSnapshot()).toMatchObject({ status: 'idle', failureCount: 0 });
    expect(phone.pending()).toBe(0);
    expect(server.rows('hives')).toHaveLength(2);
    expect(reported).toEqual([]);
  });

  it('istek her seferinde koparsa 2 sn, 4 sn, 8 sn bekleyerek dener ve sonunda tamamlar', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server);
    seed(phone);
    phone.failNext('push', 'drop-request');
    phone.failNext('push', 'drop-request');
    phone.failNext('push', 'drop-request');

    await phone.sync();
    expect(phone.pendingDelays()).toEqual([2_000]);
    await phone.advance(2_000);
    expect(phone.pendingDelays()).toEqual([4_000]);
    await phone.advance(4_000);
    expect(phone.pendingDelays()).toEqual([8_000]);
    await phone.advance(8_000);

    expect(phone.store.getSnapshot()).toMatchObject({ status: 'idle', failureCount: 0 });
    expect(phone.pending()).toBe(0);
    expect(server.rows('hives')).toHaveLength(2);
  });

  it('pull ortasında kopan bağlantı inen sayfaları kaybettirmez; tekrar denemede baştan çekmez', async () => {
    const server = createFakeSyncServer();
    const writer = createDevice(server);
    writer.repos.businesses.create(scenarioBusiness);
    writer.repos.apiaries.create(scenarioApiary());
    writer.repos.hives.createMany(
      Array.from({ length: 28 }, (_, i) =>
        scenarioHive(`0b6f2d3e-6f0a-4c1e-9d2b-${String(i).padStart(12, '0')}`, i + 1),
      ),
    );
    await writer.sync();

    const reader = createDevice(server, { pullPageSize: 10 });
    let pullCount = 0;
    const realHandle = server.handle;
    server.handle = (name, body) => {
      if (name.startsWith('sync/pull') && ++pullCount === 2) {
        throw Object.assign(new Error('fetch failed'), { name: 'FunctionsFetchError' });
      }
      return realHandle(name, body);
    };

    await reader.sync();
    expect(reader.store.getSnapshot().status).toBe('error');
    expect(reader.repos.syncState.get().cursor).toBe(10);
    expect(snapshotOf(reader)).toHaveLength(8);

    await reader.advance(DEFAULT_BACKOFF.baseMs);

    expect(reader.store.getSnapshot().status).toBe('idle');
    expect(reader.repos.syncState.get().cursor).toBe(30);
    // 1. deneme: 1 sayfa + kopan istek; 2. deneme: imleç 10'dan 2 sayfa.
    expect(pullCount).toBe(4);
    expect(snapshotOf(reader)).toEqual(snapshotOf(writer));
  });

  it('senkron sırasında uçak modu açılırsa çevrimdışı olur; kapanınca kaldığı yerden tamamlar', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server);
    phone.coordinator.start();
    seed(phone);
    phone.beforeNextRequest(() => void phone.setOnline(false));

    await phone.advance(LOCAL_CHANGE_DELAY_MS);
    expect(phone.store.getSnapshot()).toMatchObject({ status: 'offline', nextRetryAt: null });
    expect(phone.pendingDelays()).toEqual([]);
    expect(phone.pending()).toBe(4);

    await phone.setOnline(true);
    expect(phone.store.getSnapshot().status).toBe('idle');
    expect(phone.pending()).toBe(0);
    expect(server.row('businesses', IDS.business)).toBeDefined();
  });

  it('push yanıtı beklenirken aynı kayıt düzenlenirse yeni hali kaybolmaz ve sonra gider', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server);
    phone.coordinator.start();
    seed(phone);
    await phone.advance(1_000);
    phone.beforeNextRequest(() => {
      phone.repos.hives.update(HIVE_IDS[0], { name: 'Push sırasında' });
    });

    await phone.advance(LOCAL_CHANGE_DELAY_MS);

    // Giden eski hal kuyruktan çıktı; yeni hal bekliyor ve sunucudan dönen eski hal yereli ezmedi.
    expect(phone.repos.hives.getById(HIVE_IDS[0])?.name).toBe('Push sırasında');
    await phone.advance(LOCAL_CHANGE_DELAY_MS);

    expect(phone.pending()).toBe(0);
    expect(server.row('hives', HIVE_IDS[0])).toMatchObject({ name: 'Push sırasında' });
    expect(phone.repos.hives.getById(HIVE_IDS[0])?.name).toBe('Push sırasında');
  });

  it('pull sürerken yapılan düzenleme, sunucudan inen eski hal tarafından ezilmez', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server);
    phone.coordinator.start();
    seed(phone);
    await phone.advance(LOCAL_CHANGE_DELAY_MS);
    expect(phone.pending()).toBe(0);

    // Bir sonraki senkronda push boş geçer (istek yok), ilk istek pull olur.
    await phone.advance(1_000);
    phone.beforeNextRequest(() => {
      phone.repos.hives.update(HIVE_IDS[1], { notes: 'Pull sırasında' });
    });
    await phone.sync();

    expect(phone.repos.hives.getById(HIVE_IDS[1])?.notes).toBe('Pull sırasında');
    await phone.advance(LOCAL_CHANGE_DELAY_MS);
    expect(phone.pending()).toBe(0);
    expect(server.row('hives', HIVE_IDS[1])).toMatchObject({ notes: 'Pull sırasında' });
  });

  it('ebeveyn kayıt çocuğundan sonra kuyruğa girerse çocuk bir sonraki denemede yerine oturur', async () => {
    const server = createFakeSyncServer();
    const phone = createDevice(server, { pushBatchSize: 1 });
    phone.repos.businesses.create(scenarioBusiness);
    phone.repos.apiaries.create(scenarioApiary());
    phone.repos.hives.create(scenarioHive(HIVE_IDS[0], 1));
    // Arılık düzenlenince kuyrukta kovanın arkasına geçer.
    phone.repos.apiaries.update(IDS.apiary, { name: 'Ova' });

    await phone.sync();
    expect(phone.store.getSnapshot()).toMatchObject({ status: 'error', issue: 'pending_retry' });
    expect(server.row('apiaries', IDS.apiary)).toMatchObject({ name: 'Ova' });
    expect(server.row('hives', HIVE_IDS[0])).toBeUndefined();

    await phone.advance(DEFAULT_BACKOFF.baseMs);
    expect(phone.store.getSnapshot().status).toBe('idle');
    expect(server.row('hives', HIVE_IDS[0])).toBeDefined();
    expect(reported).toEqual([]);
  });
});
