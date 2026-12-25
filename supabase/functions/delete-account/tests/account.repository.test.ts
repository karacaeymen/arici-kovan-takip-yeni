import { assertEquals, assertRejects } from '@std/assert';

import type { DbClient } from '../../_shared/db/client.ts';
import { createAccountRepository } from '../repositories/account.repository.ts';

// Supabase Auth çağrıları sahte istemciyle denenir; gerçek silme yalnızca yerel Supabase'de.
const USER = '00000000-0000-4000-8000-000000000001';

type AuthError = { status?: number; message: string } | null;

function fakeClient(opts: { user?: string | null; getError?: AuthError; deleteError?: AuthError }) {
  const calls = { getUser: [] as string[], deleteUser: [] as unknown[][] };
  const client = {
    auth: {
      getUser: (token: string) => {
        calls.getUser.push(token);
        const user = opts.user === undefined ? { id: USER } : opts.user && { id: opts.user };
        return Promise.resolve({ data: { user }, error: opts.getError ?? null });
      },
      admin: {
        deleteUser: (...args: unknown[]) => {
          calls.deleteUser.push(args);
          return Promise.resolve({ data: {}, error: opts.deleteError ?? null });
        },
      },
    },
  };
  return { client: client as unknown as DbClient, calls };
}

Deno.test('findUserId belirteci Auth sunucusuna sorar', async () => {
  const { client, calls } = fakeClient({});
  assertEquals(await createAccountRepository(client).findUserId('belirtec'), USER);
  assertEquals(calls.getUser, ['belirtec']);
});

Deno.test('findUserId geçersiz belirteçte null döner', async () => {
  const { client } = fakeClient({ user: null, getError: { status: 403, message: 'bad jwt' } });
  assertEquals(await createAccountRepository(client).findUserId('x'), null);
});

Deno.test('deleteUser kalıcı siler (soft delete değil)', async () => {
  const { client, calls } = fakeClient({});
  assertEquals(await createAccountRepository(client).deleteUser(USER), true);
  assertEquals(calls.deleteUser, [[USER]]);
});

Deno.test('deleteUser: kullanıcı yoksa false, başka hata fırlatılır', async () => {
  const missing = fakeClient({ deleteError: { status: 404, message: 'User not found' } });
  assertEquals(await createAccountRepository(missing.client).deleteUser(USER), false);
  const broken = fakeClient({ deleteError: { status: 500, message: 'db down' } });
  await assertRejects(
    () => createAccountRepository(broken.client).deleteUser(USER),
    Error,
    'db down',
  );
});
