import {
  createSyncClient,
  type FunctionsInvoker,
  SYNC_TABLES,
  type SyncTable,
} from '../data/api/sync.client';
import { createRepositories } from '../data/repositories';
import { createFixedClock, type FixedClock } from '../lib/clock';
import { createSyncCoordinator, type Timer } from '../services/sync/SyncCoordinator';
import { createSyncPullService } from '../services/sync/SyncPullService';
import { createSyncPushService } from '../services/sync/SyncPushService';
import { createSyncStore } from '../services/sync/syncStore';
import type { SyncTriggerReason } from '../services/sync/syncTriggers';

import { IDS } from './domain-fixtures';
import { createTestDatabase } from './test-database';

// Çevrimdışı ve çoklu cihaz senaryo testleri (TODO.md T7.2) için ortam: bellekte çalışan sahte bir
// `sync` sunucusu ve her biri kendi SQLite veritabanı, saati, ağı ve zamanlayıcısıyla çalışan
// "cihazlar". Cihazlarda gerçek repository'ler, gerçek push/pull servisleri, gerçek koordinatör ve
// gerçek `createSyncClient` kullanılır; yalnızca `functions.invoke` (ağ) ve platform olayları
// sahtedir.
//
// Sahte sunucu, `supabase/migrations/20261029001100_sync_functions.sql`'daki kuralları taklit eder:
// - LWW: kayıt yoksa eklenir; varsa yalnızca gelen `updatedAt` daha yeniyse yazılır (`applied`),
//   değilse `stale`. Güncellemede `id`, `businessId`, `ownerId`, `createdAt` değişmez.
// - Cihaz saati sunucudan 10 dakikadan fazla ilerideyse `clock_skew` reddi.
// - Ebeveyn kayıt yoksa `missing_parent` (yabancı anahtar, 23503).
// - Her yazma global, artan bir `sync_seq` alır; pull bu sırayla, `limit + 1` okuyarak sayfalar.
// - Zaman damgaları Postgres'in `to_jsonb` biçiminde döner (`…+00:00`, ms yoksa kesirsiz).

export const SCENARIO_T0 = '2026-11-01T08:00:00.000Z';
const MAX_SKEW_MS = 10 * 60_000;

/** Yabancı anahtar alanı → ebeveyn tablo (sunucudaki `references` tanımları). */
const PARENT_FIELDS: Record<string, SyncTable> = {
  businessId: 'businesses',
  apiaryId: 'apiaries',
  hiveId: 'hives',
  fromApiaryId: 'apiaries',
  toApiaryId: 'apiaries',
};
const IMMUTABLE_FIELDS = ['id', 'businessId', 'ownerId', 'createdAt'];

type Row = Record<string, unknown> & { id: string; updatedAt: string };

/** Postgres `timestamptz` → `to_jsonb` biçimi. */
export function toPostgresTimestamp(value: string): string {
  const iso = new Date(value).toISOString();
  // Postgres kesirdeki sondaki sıfırları yazmaz: .500 → .5, .000 → (yok).
  return (
    iso.replace(/\.(\d*?)0*Z$/, (_, digits: string) => (digits ? `.${digits}` : '')) + '+00:00'
  );
}

const TIMESTAMP_FIELDS = ['createdAt', 'updatedAt', 'deletedAt'];

export function createFakeSyncServer(serverClock: FixedClock = createFixedClock(SCENARIO_T0)) {
  const tables = new Map<SyncTable, Map<string, { row: Row; seq: number }>>(
    SYNC_TABLES.map((table) => [table, new Map()]),
  );
  let seq = 0;
  const requests: string[] = [];

  const hasParent = (table: SyncTable, row: Row): boolean =>
    Object.entries(PARENT_FIELDS).every(([field, parent]) => {
      if (table === 'businesses' || row[field] == null) return true;
      return tables.get(parent)!.has(String(row[field]));
    });

  const applyOne = (table: SyncTable, row: Row) => {
    if (Date.parse(row.updatedAt) > serverClock.now().getTime() + MAX_SKEW_MS) {
      return { table, id: row.id, status: 'rejected', reason: 'clock_skew' };
    }
    if (!hasParent(table, row)) {
      return { table, id: row.id, status: 'rejected', reason: 'missing_parent' };
    }
    const existing = tables.get(table)!.get(row.id);
    if (existing && Date.parse(existing.row.updatedAt) >= Date.parse(row.updatedAt)) {
      return { table, id: row.id, status: 'stale' };
    }
    const stored: Row = { ...row };
    for (const field of TIMESTAMP_FIELDS) {
      if (typeof stored[field] === 'string') stored[field] = toPostgresTimestamp(stored[field]);
    }
    if (existing) IMMUTABLE_FIELDS.forEach((field) => (stored[field] = existing.row[field]));
    seq += 1;
    tables.get(table)!.set(row.id, { row: stored, seq });
    return { table, id: row.id, status: 'applied' };
  };

  const push = (changes: { table: SyncTable; row: Row }[]) => {
    const results = new Array<unknown>(changes.length);
    // Sunucu ebeveyn tabloları önce uygular (sync-push.service.ts).
    for (const table of SYNC_TABLES) {
      changes.forEach((change, i) => {
        if (change.table === table) results[i] = applyOne(table, change.row);
      });
    }
    return { results };
  };

  const pull = (cursor: number, limit: number) => {
    const all = [...tables.entries()]
      .flatMap(([table, rows]) => [...rows.values()].map((entry) => ({ table, ...entry })))
      .filter((entry) => entry.seq > cursor)
      .sort((a, b) => a.seq - b.seq)
      .slice(0, limit + 1);
    const page = all.slice(0, limit);
    return {
      changes: page.map(({ table, row }) => ({ table, row: structuredClone(row) })),
      cursor: page.at(-1)?.seq ?? cursor,
      hasMore: all.length > limit,
    };
  };

  return {
    clock: serverClock,
    requests,
    /** Sunucudaki satır (yoksa `undefined`). */
    row(table: SyncTable, id: string): Row | undefined {
      return tables.get(table)!.get(id)?.row;
    },
    /** Tablodaki satırlar (silinmişler dahil). */
    rows(table: SyncTable): Row[] {
      return [...tables.get(table)!.values()].map((entry) => entry.row);
    },
    handle(name: string, body: Record<string, unknown> | undefined): unknown {
      requests.push(name.split('?')[0]!);
      if (name === 'sync/push') {
        return push((body as { changes: { table: SyncTable; row: Row }[] }).changes);
      }
      const query = new URLSearchParams(name.split('?')[1]);
      return pull(Number(query.get('cursor')), Number(query.get('limit')));
    },
  };
}

export type FakeSyncServer = ReturnType<typeof createFakeSyncServer>;

/** Elle ilerletilen zamanlayıcı; `fire()` vadesi gelenleri çalıştırır. */
function createManualTimer(clock: FixedClock) {
  const pending = new Map<number, { callback: () => void; at: number }>();
  let next = 1;
  const timer: Timer = {
    setTimeout: (callback, ms) => {
      pending.set(next, { callback, at: clock.now().getTime() + ms });
      return next++;
    },
    clearTimeout: (handle) => {
      pending.delete(handle as number);
    },
  };
  return {
    timer,
    pendingDelays: () => [...pending.values()].map((entry) => entry.at - clock.now().getTime()),
    /** Saati `ms` ileri alır ve vadesi gelen zamanlayıcıları çalıştırır. */
    advance(ms: number): void {
      clock.advance(ms);
      const now = clock.now().getTime();
      for (const [handle, entry] of [...pending.entries()]) {
        if (entry.at <= now) {
          pending.delete(handle);
          entry.callback();
        }
      }
    },
  };
}

type Fault = 'drop-request' | 'drop-response';

export interface DeviceOptions {
  /** Cihaz saatinin sunucu saatinden farkı (ms; eksi = geride). */
  clockOffsetMs?: number;
  pushBatchSize?: number;
  pullPageSize?: number;
}

/** Sahte sunucuya bağlı bir telefon. Başlangıçta çevrimiçidir; `start()` çağrılmamıştır. */
export function createDevice(server: FakeSyncServer, options: DeviceOptions = {}) {
  const db = createTestDatabase();
  const clock = createFixedClock(
    new Date(server.clock.now().getTime() + (options.clockOffsetMs ?? 0)),
  );
  const repos = createRepositories(db, clock);
  const store = createSyncStore();
  const timers = createManualTimer(clock);
  let online = true;
  let onTrigger: ((reason: SyncTriggerReason) => void) | undefined;
  const faults: { operation: 'push' | 'pull'; fault: Fault }[] = [];
  /** Bir sonraki istekten hemen önce çalışır (ör. istek sürerken kullanıcının yaptığı kayıt). */
  let beforeNextRequest: (() => void) | undefined;

  const networkError = () =>
    Object.assign(new Error('fetch failed'), { name: 'FunctionsFetchError' });

  const functions: FunctionsInvoker = {
    async invoke(name, { body }) {
      await Promise.resolve();
      const hook = beforeNextRequest;
      beforeNextRequest = undefined;
      hook?.();
      if (!online) throw networkError();
      const operation = name.startsWith('sync/push') ? 'push' : 'pull';
      const index = faults.findIndex((entry) => entry.operation === operation);
      const fault = index >= 0 ? faults.splice(index, 1)[0]!.fault : undefined;
      if (fault === 'drop-request') throw networkError();
      // JSON'dan geçirilir: sunucu ile cihaz aynı nesneyi paylaşmasın.
      const data = JSON.parse(
        JSON.stringify(server.handle(name, body && JSON.parse(JSON.stringify(body)))),
      ) as unknown;
      if (fault === 'drop-response') throw networkError();
      return { data, error: null };
    },
  };
  const client = createSyncClient(functions);

  const coordinator = createSyncCoordinator({
    push: createSyncPushService({
      outbox: repos.outbox,
      client,
      batchSize: options.pushBatchSize,
    }),
    pull: createSyncPullService({
      client,
      syncState: repos.syncState,
      targets: repos,
      pageSize: options.pullPageSize,
    }),
    syncState: repos.syncState,
    store,
    clock,
    timer: timers.timer,
    triggers: {
      isOnline: async () => online,
      subscribe: (listener) => {
        onTrigger = listener;
        return () => {
          onTrigger = undefined;
        };
      },
    },
    localChanges: { subscribe: (listener) => repos.outbox.onLocalChange(listener) },
  });

  return {
    db,
    clock,
    repos,
    store,
    coordinator,
    /** Bekleyen zamanlayıcılar (yeniden deneme, yerel kayıt beklemesi) için kalan süreler. */
    pendingDelays: timers.pendingDelays,
    /** Cihaz ve sunucu saatini birlikte ilerletir, vadesi gelen zamanlayıcıları çalıştırır. */
    async advance(ms: number): Promise<void> {
      server.clock.advance(ms);
      timers.advance(ms);
      await settle();
    },
    /** Uçak modu: kapanınca ağ olayı tetiklenir (gerçek `syncTriggers` gibi). */
    async setOnline(value: boolean): Promise<void> {
      const cameBack = value && !online;
      online = value;
      if (cameBack) onTrigger?.('network');
      await settle();
    },
    async foreground(): Promise<void> {
      onTrigger?.('foreground');
      await settle();
    },
    /** Sıradaki push ya da pull isteğinde bağlantı kopar (istekten önce ya da yanıttan önce). */
    failNext(operation: 'push' | 'pull', fault: Fault): void {
      faults.push({ operation, fault });
    },
    beforeNextRequest(hook: () => void): void {
      beforeNextRequest = hook;
    },
    async sync() {
      const snapshot = await coordinator.sync();
      await settle();
      return snapshot;
    },
    pending: () => repos.outbox.count(),
  };
}

export type Device = ReturnType<typeof createDevice>;

/** Bekleyen tüm söz zincirlerinin (koordinatörün `void sync()` çağrıları) bitmesini bekler. */
export async function settle(): Promise<void> {
  for (let i = 0; i < 50; i += 1) await new Promise<void>((resolve) => setImmediate(resolve));
}

/** İşletme, arılık ve kovan oluşturma girdileri (repository `create`). */
export const scenarioBusiness = { id: IDS.business, ownerId: IDS.user, name: 'Karaca Arıcılık' };
export const scenarioApiary = (id: string = IDS.apiary, name = 'Yayla') => ({
  id,
  businessId: IDS.business,
  name,
  climateProfileCode: null,
  latitude: null,
  longitude: null,
  locationSource: null,
  notes: null,
});
export const scenarioHive = (id: string, number: number, apiaryId: string = IDS.apiary) => ({
  id,
  businessId: IDS.business,
  apiaryId,
  number,
  name: null,
  status: 'active' as const,
  notes: null,
});

/** İki cihazın yerel verisi ile sunucunun aynı olduğunu karşılaştırmak için sade görünüm. */
export function snapshotOf(device: Device, table: 'apiaries' | 'hives' = 'hives') {
  const repo = device.repos[table] as { query(): { all(): Row[] } };
  return repo
    .query()
    .all()
    .map((row) => {
      const normalized: Record<string, unknown> = { ...row };
      for (const field of TIMESTAMP_FIELDS) {
        const value = normalized[field];
        if (typeof value === 'string') normalized[field] = new Date(value).toISOString();
      }
      return normalized;
    })
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
}
