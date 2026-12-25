import { assertEquals } from '@std/assert';

import { createFixedClock } from '../../_shared/clock.ts';
import type {
  EntitlementRepository,
  EntitlementRow,
  UpsertResult,
} from '../repositories/entitlement.repository.ts';
import {
  createEntitlementService,
  type RevenueCatEvent,
  resolveUserId,
  safeEqual,
} from '../services/entitlement.service.ts';

const USER = '00000000-0000-4000-8000-0000000000aa';
const OTHER = '00000000-0000-4000-8000-0000000000bb';
const T0 = Date.parse('2026-12-25T10:00:00Z');
const MONTH = 30 * 24 * 60 * 60 * 1000;

/** Bellekte duran sahte repository. `knownUsers` dışındaki kullanıcıya yazma `unknown_user` döner. */
function fakeRepo(knownUsers = [USER, OTHER]) {
  const rows = new Map<string, EntitlementRow>();
  const key = (userId: string, id: string) => `${userId}/${id}`;
  const repository: EntitlementRepository = {
    listForUser: (userId) =>
      Promise.resolve([...rows.values()].filter((r) => r.user_id === userId)),
    upsert: (batch): Promise<UpsertResult> => {
      if (batch.some((r) => !knownUsers.includes(r.user_id)))
        return Promise.resolve('unknown_user');
      for (const r of batch) rows.set(key(r.user_id, r.entitlement_id), r);
      return Promise.resolve('ok');
    },
    deleteForUser: (userId) => {
      for (const [k, r] of rows) if (r.user_id === userId) rows.delete(k);
      return Promise.resolve();
    },
  };
  return { repository, rows };
}

function service(repo = fakeRepo()) {
  return {
    ...repo,
    service: createEntitlementService({
      repository: repo.repository,
      expectedAuthorization: () => 'Bearer dogru-deger-1234567890',
      clock: createFixedClock('2026-12-25T12:00:00Z'),
    }),
  };
}

const event = (overrides: Partial<RevenueCatEvent> = {}): RevenueCatEvent => ({
  id: 'olay-1',
  type: 'INITIAL_PURCHASE',
  event_timestamp_ms: T0,
  app_user_id: USER,
  entitlement_ids: ['pro'],
  expiration_at_ms: T0 + MONTH,
  product_id: 'pro_monthly',
  store: 'APP_STORE',
  environment: 'PRODUCTION',
  ...overrides,
});

Deno.test('ilk satın alma hakkı bitiş zamanıyla yazar', async () => {
  const { service: s, rows } = service();
  assertEquals(await s.handleEvent(event()), {
    kind: 'applied',
    userId: USER,
    entitlementIds: ['pro'],
  });
  assertEquals(
    [...rows.values()],
    [
      {
        user_id: USER,
        entitlement_id: 'pro',
        expires_at: new Date(T0 + MONTH).toISOString(),
        product_id: 'pro_monthly',
        store: 'APP_STORE',
        environment: 'PRODUCTION',
        last_event_id: 'olay-1',
        last_event_at: new Date(T0).toISOString(),
        updated_at: '2026-12-25T12:00:00.000Z',
      },
    ],
  );
});

Deno.test('yenileme bitiş zamanını ileri alır, süre bitimi geri çeker', async () => {
  const { service: s, rows } = service();
  await s.handleEvent(event());
  await s.handleEvent(
    event({
      id: 'olay-2',
      type: 'RENEWAL',
      event_timestamp_ms: T0 + MONTH,
      expiration_at_ms: T0 + 2 * MONTH,
    }),
  );
  assertEquals(rows.get(`${USER}/pro`)?.expires_at, new Date(T0 + 2 * MONTH).toISOString());
  await s.handleEvent(
    event({
      id: 'olay-3',
      type: 'EXPIRATION',
      event_timestamp_ms: T0 + 2 * MONTH,
      expiration_at_ms: null,
    }),
  );
  assertEquals(rows.get(`${USER}/pro`)?.expires_at, new Date(T0 + 2 * MONTH).toISOString());
});

Deno.test('aynı olay ya da daha eski bir olay yeniden gelirse uygulanmaz', async () => {
  const { service: s, rows } = service();
  await s.handleEvent(event({ id: 'olay-2', event_timestamp_ms: T0 + 1000 }));
  assertEquals(await s.handleEvent(event({ id: 'olay-2', event_timestamp_ms: T0 + 1000 })), {
    kind: 'ignored',
    reason: 'stale',
  });
  assertEquals(
    await s.handleEvent(event({ id: 'olay-1', type: 'EXPIRATION', expiration_at_ms: T0 })),
    { kind: 'ignored', reason: 'stale' },
  );
  assertEquals(rows.get(`${USER}/pro`)?.last_event_id, 'olay-2');
});

Deno.test('ömür boyu ürün: bitiş yok; iadesi (CANCELLATION) hakkı o anda bitirir', async () => {
  const { service: s, rows } = service();
  await s.handleEvent(event({ type: 'NON_RENEWING_PURCHASE', expiration_at_ms: null }));
  assertEquals(rows.get(`${USER}/pro`)?.expires_at, null);
  await s.handleEvent(
    event({
      id: 'olay-2',
      type: 'CANCELLATION',
      event_timestamp_ms: T0 + 5000,
      expiration_at_ms: null,
    }),
  );
  assertEquals(rows.get(`${USER}/pro`)?.expires_at, new Date(T0 + 5000).toISOString());
});

Deno.test('test, ilgisiz ve hakkı olmayan olaylar yok sayılır', async () => {
  const { service: s, rows } = service();
  assertEquals(await s.handleEvent(event({ type: 'TEST' })), { kind: 'ignored', reason: 'test' });
  assertEquals(await s.handleEvent(event({ type: 'EXPERIMENT_ENROLLMENT' })), {
    kind: 'ignored',
    reason: 'unsupported_type',
  });
  assertEquals(await s.handleEvent(event({ entitlement_ids: null })), {
    kind: 'ignored',
    reason: 'no_entitlements',
  });
  assertEquals(rows.size, 0);
});

Deno.test('eski entitlement_id alanı da okunur', async () => {
  const { service: s } = service();
  assertEquals(await s.handleEvent(event({ entitlement_ids: undefined, entitlement_id: 'pro' })), {
    kind: 'applied',
    userId: USER,
    entitlementIds: ['pro'],
  });
});

Deno.test('anonim ya da veritabanında olmayan kullanıcı yok sayılır', async () => {
  const { service: s, rows } = service(fakeRepo([USER]));
  assertEquals(await s.handleEvent(event({ app_user_id: '$RCAnonymousID:abc', aliases: [] })), {
    kind: 'ignored',
    reason: 'unknown_user',
  });
  assertEquals(await s.handleEvent(event({ app_user_id: OTHER })), {
    kind: 'ignored',
    reason: 'unknown_user',
  });
  assertEquals(rows.size, 0);
});

Deno.test('resolveUserId: ilk UUID kimliği küçük harfle alır', () => {
  assertEquals(
    resolveUserId(event({ app_user_id: '$RCAnonymousID:x', aliases: ['y', USER.toUpperCase()] })),
    USER,
  );
  assertEquals(resolveUserId(event({ app_user_id: null, original_app_user_id: OTHER })), OTHER);
});

Deno.test('TRANSFER hakları yeni kullanıcıya taşır', async () => {
  const { service: s, rows } = service();
  await s.handleEvent(event());
  assertEquals(
    await s.handleEvent(
      event({
        id: 'olay-2',
        type: 'TRANSFER',
        event_timestamp_ms: T0 + 1000,
        transferred_from: [USER],
        transferred_to: [OTHER],
      }),
    ),
    { kind: 'transferred', to: OTHER, entitlementIds: ['pro'] },
  );
  assertEquals([...rows.keys()], [`${OTHER}/pro`]);
  assertEquals(rows.get(`${OTHER}/pro`)?.expires_at, new Date(T0 + MONTH).toISOString());
});

Deno.test('TRANSFER hedefi tanınmıyorsa eski kullanıcının hakkı yine silinir', async () => {
  const { service: s, rows } = service();
  await s.handleEvent(event());
  assertEquals(
    await s.handleEvent(
      event({
        id: 'olay-2',
        type: 'TRANSFER',
        transferred_from: [USER],
        transferred_to: ['$RCAnonymousID:z'],
      }),
    ),
    { kind: 'ignored', reason: 'unknown_user' },
  );
  assertEquals(rows.size, 0);
});

Deno.test('authorize: yalnızca tanımlı değerle aynı başlık geçer', () => {
  const { service: s } = service();
  assertEquals(s.authorize('Bearer dogru-deger-1234567890'), 'ok');
  assertEquals(s.authorize('Bearer yanlis'), 'unauthorized');
  assertEquals(s.authorize(undefined), 'unauthorized');
  const unset = createEntitlementService({
    repository: fakeRepo().repository,
    expectedAuthorization: () => undefined,
  });
  assertEquals(unset.authorize('Bearer herhangi'), 'not_configured');
});

Deno.test('safeEqual', () => {
  assertEquals(safeEqual('abc', 'abc'), true);
  assertEquals(safeEqual('abc', 'abd'), false);
  assertEquals(safeEqual('abc', 'abcd'), false);
  assertEquals(safeEqual('', ''), true);
});
