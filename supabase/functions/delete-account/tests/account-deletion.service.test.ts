import { assertEquals, assertRejects } from '@std/assert';

import { createLogger } from '../../_shared/observability/logger.ts';
import { userAuthorization } from '../../_shared/tests/fake-jwt.ts';
import type { AccountRepository } from '../repositories/account.repository.ts';
import { createAccountDeletionService } from '../services/account-deletion.service.ts';

const USER = '00000000-0000-4000-8000-000000000001';
const OTHER = '00000000-0000-4000-8000-000000000002';

function setup(overrides: Partial<AccountRepository> = {}) {
  const calls = { tokens: [] as string[], deleted: [] as string[] };
  const lines: { level: string; body: Record<string, unknown> }[] = [];
  const accounts: AccountRepository = {
    findUserId: (token) => {
      calls.tokens.push(token);
      return Promise.resolve(USER);
    },
    deleteUser: (userId) => {
      calls.deleted.push(userId);
      return Promise.resolve(true);
    },
    ...overrides,
  };
  const logger = createLogger(
    { function: 'delete-account' },
    { sink: (level, line) => lines.push({ level, body: JSON.parse(line) }) },
  );
  return { service: createAccountDeletionService({ accounts, logger }), calls, lines };
}

const auth = (userId = USER) => ({ userId, authorization: userAuthorization(userId) });

Deno.test('belirteç Auth sunucusunda doğrulanır, yalnızca sahibi silinir', async () => {
  const { service, calls, lines } = setup();
  assertEquals(await service.deleteAccount(auth()), { kind: 'deleted' });
  assertEquals(calls.tokens, [userAuthorization(USER).replace('Bearer ', '')]);
  assertEquals(calls.deleted, [USER]);
  assertEquals(
    lines.map((l) => [l.level, l.body.msg]),
    [['info', 'account_deleted']],
  );
});

Deno.test('belirteç geçersizse ya da kullanıcı yoksa hiçbir şey silinmez', async () => {
  const { service, calls } = setup({ findUserId: () => Promise.resolve(null) });
  assertEquals(await service.deleteAccount(auth()), { kind: 'unauthorized' });
  assertEquals(calls.deleted, []);
});

Deno.test('doğrulanan kullanıcı JWT içeriğinden farklıysa silinmez', async () => {
  const { service, calls, lines } = setup({ findUserId: () => Promise.resolve(OTHER) });
  assertEquals(await service.deleteAccount(auth()), { kind: 'unauthorized' });
  assertEquals(calls.deleted, []);
  assertEquals(lines[0]?.level, 'warn');
});

Deno.test('kullanıcı silme sırasında yok olduysa yine silindi sayılır', async () => {
  const { service } = setup({ deleteUser: () => Promise.resolve(false) });
  assertEquals(await service.deleteAccount(auth()), { kind: 'deleted' });
});

Deno.test('Auth hatası yukarı iletilir', async () => {
  const { service } = setup({ deleteUser: () => Promise.reject(new Error('auth kapalı')) });
  await assertRejects(() => service.deleteAccount(auth()), Error, 'auth kapalı');
});
