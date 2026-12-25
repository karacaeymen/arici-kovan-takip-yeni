import { setErrorReporter } from '../../../lib/observability/report';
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

// T7.2 senaryosu: aynı işletmeye iki telefondan (ör. Eymen ve Faruk) çevrimdışı ya da eş zamanlı
// yazmak. Çakışma kuralı kayıt düzeyinde LWW'dir: `updatedAt`'i büyük olan satırın tamamı kazanır.
// Bkz. docs/test-plans/offline.md, C bölümü.

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const reported: unknown[] = [];
beforeAll(() => setErrorReporter((error) => reported.push(error)));
afterAll(() => setErrorReporter(undefined));
beforeEach(() => {
  reported.length = 0;
});

const MINUTE = 60_000;

/** Ortak başlangıç: A işletmeyi, arılığı ve iki kovanı açar; B ilk senkronla hepsini indirir. */
async function twoPhones(options: { bClockOffsetMs?: number } = {}) {
  const server = createFakeSyncServer();
  const a = createDevice(server);
  a.repos.businesses.create(scenarioBusiness);
  a.repos.apiaries.create(scenarioApiary());
  a.repos.hives.create(scenarioHive(HIVE_IDS[0], 1));
  a.repos.hives.create(scenarioHive(HIVE_IDS[1], 2));
  await a.sync();
  const b = createDevice(server, { clockOffsetMs: options.bClockOffsetMs });
  await b.sync();
  expect(snapshotOf(b)).toEqual(snapshotOf(a));
  return { server, a, b };
}

/** Saati iki cihazda (ve sunucuda) birlikte ilerletir. */
async function wait(devices: Device[], ms: number) {
  const [first, ...rest] = devices;
  // Sunucu saati ilk cihazın `advance`'ıyla bir kez ilerler; diğerlerinin yalnızca saati ilerler.
  await first!.advance(ms);
  rest.forEach((device) => device.clock.advance(ms));
}

/** Herkes iki tur senkronlar: önce gönderir, sonra diğerinin gönderdiğini indirir. */
async function syncAll(...devices: Device[]) {
  for (const device of devices) await device.sync();
  for (const device of devices) await device.sync();
}

describe('iki cihazda eş zamanlı düzenleme', () => {
  it('ikisi de çevrimdışıyken aynı kovanı düzenlerse sonra düzenleyenin satırı kazanır ve iki telefon eşitlenir', async () => {
    const { server, a, b } = await twoPhones();
    await a.setOnline(false);
    await b.setOnline(false);

    await wait([a, b], MINUTE);
    a.repos.hives.update(HIVE_IDS[0], { name: 'A adı' });
    await wait([a, b], MINUTE);
    b.repos.hives.update(HIVE_IDS[0], { notes: 'B notu' });

    await a.setOnline(true);
    await b.setOnline(true);
    await syncAll(a, b);

    // Kayıt düzeyinde LWW: B'nin satırı (A'nın adını görmeden yazıldığı için ad boş) kazanır.
    expect(server.row('hives', HIVE_IDS[0])).toMatchObject({ name: null, notes: 'B notu' });
    expect(snapshotOf(a)).toEqual(snapshotOf(b));
    expect(a.pending() + b.pending()).toBe(0);
  });

  it('sonra yapılan düzenleme önce gönderilmiş olsa da kazanır; geç gelenin eski hali atılır', async () => {
    const { server, a, b } = await twoPhones();
    await b.setOnline(false);

    await wait([a, b], MINUTE);
    b.repos.hives.update(HIVE_IDS[0], { name: 'B (eski)' });
    await wait([a, b], MINUTE);
    a.repos.hives.update(HIVE_IDS[0], { name: 'A (yeni)' });
    await a.sync();

    await b.setOnline(true);
    await b.sync();

    expect(server.row('hives', HIVE_IDS[0])).toMatchObject({ name: 'A (yeni)' });
    expect(b.repos.hives.getById(HIVE_IDS[0])?.name).toBe('A (yeni)');
    expect(b.pending()).toBe(0);
    expect(snapshotOf(a)).toEqual(snapshotOf(b));
  });

  it('farklı kayıtlardaki çevrimdışı değişikliklerin hepsi iki telefonda da birleşir', async () => {
    const { a, b } = await twoPhones();
    await a.setOnline(false);
    await b.setOnline(false);

    a.repos.hives.update(HIVE_IDS[0], { name: 'A düzenledi' });
    a.repos.hives.create(scenarioHive(HIVE_IDS[2], 3));
    b.repos.hives.update(HIVE_IDS[1], { name: 'B düzenledi' });
    b.repos.hives.create(scenarioHive(HIVE_IDS[3], 4));
    await wait([a, b], MINUTE);

    await a.setOnline(true);
    await b.setOnline(true);
    await syncAll(a, b);

    expect(snapshotOf(a)).toEqual(snapshotOf(b));
    expect(snapshotOf(a).map((hive) => [hive.number, hive.name])).toEqual([
      [1, 'A düzenledi'],
      [2, 'B düzenledi'],
      [3, null],
      [4, null],
    ]);
  });

  it('ikisi aynı numarayla kovan açarsa ikisi de korunur (sunucuda benzersizlik yok)', async () => {
    const { server, a, b } = await twoPhones();
    await a.setOnline(false);
    await b.setOnline(false);
    a.repos.hives.create(scenarioHive(HIVE_IDS[2], 3));
    b.repos.hives.create(scenarioHive(HIVE_IDS[3], 3));

    await a.setOnline(true);
    await b.setOnline(true);
    await syncAll(a, b);

    expect(server.rows('hives').filter((hive) => hive.number === 3)).toHaveLength(2);
    expect(snapshotOf(a)).toEqual(snapshotOf(b));
  });

  it('silme, daha önce yapılmış bir düzenlemeye karşı kazanır; kayıt iki telefondan da kalkar', async () => {
    const { server, a, b } = await twoPhones();
    await b.setOnline(false);

    await wait([a, b], MINUTE);
    b.repos.hives.update(HIVE_IDS[1], { notes: 'Silinmeden önce' });
    await wait([a, b], MINUTE);
    a.repos.hives.remove(HIVE_IDS[1]);
    await a.sync();

    await b.setOnline(true);
    await syncAll(a, b);

    expect(server.row('hives', HIVE_IDS[1])?.deletedAt).not.toBeNull();
    expect(b.repos.hives.getById(HIVE_IDS[1])).toBeUndefined();
    expect(snapshotOf(a)).toEqual(snapshotOf(b));
  });

  it('silmeden sonra yapılan (silmeyi görmemiş) düzenleme kaydı geri getirir', async () => {
    const { server, a, b } = await twoPhones();
    await b.setOnline(false);

    await wait([a, b], MINUTE);
    a.repos.hives.remove(HIVE_IDS[1]);
    await a.sync();
    await wait([a, b], MINUTE);
    b.repos.hives.update(HIVE_IDS[1], { notes: 'Silindiğini bilmiyordum' });

    await b.setOnline(true);
    await syncAll(a, b);

    // Kayıt düzeyinde LWW'nin bilinen sonucu (docs/test-plans/offline.md, C5).
    expect(server.row('hives', HIVE_IDS[1])).toMatchObject({ deletedAt: null });
    expect(a.repos.hives.getById(HIVE_IDS[1])?.notes).toBe('Silindiğini bilmiyordum');
    expect(snapshotOf(a)).toEqual(snapshotOf(b));
  });

  it('iki telefon çevrimiçi ve kendiliğinden senkronlarken peş peşe düzenlemeler eşitlenir', async () => {
    const { a, b } = await twoPhones();
    a.coordinator.start();
    b.coordinator.start();

    for (let round = 0; round < 3; round += 1) {
      a.repos.hives.update(HIVE_IDS[0], { notes: `A ${round}` });
      await wait([a, b], 1_000);
      b.repos.hives.update(HIVE_IDS[1], { notes: `B ${round}` });
      await wait([b, a], 5_000);
      await a.foreground();
      await b.foreground();
    }
    await a.foreground();

    expect(a.pending() + b.pending()).toBe(0);
    expect(snapshotOf(a)).toEqual(snapshotOf(b));
    expect(snapshotOf(a).map((hive) => hive.notes)).toEqual(['A 2', 'B 2']);
  });
});

describe('yeni telefon', () => {
  it('ilk senkronda her şeyi indirir; ebeveyni sonradan düzenlenen kayıtlar ve silinenler doğru yerleşir', async () => {
    const { server, a } = await twoPhones();
    a.repos.hives.remove(HIVE_IDS[1]);
    // Arılık kovanlardan sonra düzenlendiği için pull'da kovanlardan sonra gelir.
    a.repos.apiaries.update(scenarioApiary().id, { name: 'Ova' });
    await a.sync();

    const c = createDevice(server, { pullPageSize: 2 });
    await c.sync();

    expect(c.store.getSnapshot().status).toBe('idle');
    expect(snapshotOf(c)).toEqual(snapshotOf(a));
    expect(snapshotOf(c, 'apiaries')).toEqual(snapshotOf(a, 'apiaries'));
    expect(c.repos.hives.getById(HIVE_IDS[1])).toBeUndefined();
    expect(c.pending()).toBe(0);
  });
});

describe('cihaz saati yanlışken', () => {
  it('saati 15 dk ileri olan telefonun kaydı reddedilmez, sunucu saati yetişince kabul edilir', async () => {
    const { a, b } = await twoPhones({ bClockOffsetMs: 15 * MINUTE });
    b.repos.hives.update(HIVE_IDS[0], { name: 'İleri saat' });

    await b.sync();
    expect(b.store.getSnapshot()).toMatchObject({ status: 'error', issue: 'pending_retry' });
    expect(b.pending()).toBe(1);

    // Bekleme üstel artar; sunucu saati kaydın damgasından 10 dk geriye düşünce kabul edilir.
    for (let i = 0; i < 12 && b.pending() > 0; i += 1) {
      const [delay] = b.pendingDelays();
      await b.advance(delay!);
    }

    expect(b.pending()).toBe(0);
    expect(b.store.getSnapshot().status).toBe('idle');
    await a.sync();
    expect(a.repos.hives.getById(HIVE_IDS[0])?.name).toBe('İleri saat');
    expect(reported).toEqual([]);
  });

  it('saati geri olan telefonun sonradan yaptığı düzenleme, öncekine yenilir (bilinen sınır)', async () => {
    const { server, a, b } = await twoPhones({ bClockOffsetMs: -30 * MINUTE });

    await wait([a, b], MINUTE);
    a.repos.hives.update(HIVE_IDS[0], { name: 'A önce' });
    await a.sync();
    await wait([a, b], MINUTE);
    // B gerçekte sonra yazıyor ama saati 30 dk geride; B, A'nın halini indirmeden düzenliyor.
    b.repos.hives.update(HIVE_IDS[0], { name: 'B sonra' });
    await syncAll(b, a);

    expect(server.row('hives', HIVE_IDS[0])).toMatchObject({ name: 'A önce' });
    expect(snapshotOf(a)).toEqual(snapshotOf(b));
  });

  it('saati geri olan telefon, indirdiği kaydı düzenlerse damga ileri alınır ve düzenleme kaybolmaz', async () => {
    const { server, a, b } = await twoPhones({ bClockOffsetMs: -30 * MINUTE });

    await wait([a, b], MINUTE);
    a.repos.hives.update(HIVE_IDS[0], { name: 'A önce' });
    await a.sync();
    await b.sync();
    await wait([a, b], MINUTE);
    b.repos.hives.update(HIVE_IDS[0], { name: 'B indirdikten sonra' });
    await syncAll(b, a);

    expect(server.row('hives', HIVE_IDS[0])).toMatchObject({ name: 'B indirdikten sonra' });
    expect(snapshotOf(a)).toEqual(snapshotOf(b));
  });
});
