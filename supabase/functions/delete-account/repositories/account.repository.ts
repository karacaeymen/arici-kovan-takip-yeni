import { createServiceClient, type DbClient } from '../../_shared/db/client.ts';

export interface AccountRepository {
  /**
   * Erişim belirtecini Auth sunucusuna doğrulatır. Belirteç geçerliyse ve kullanıcı hâlâ varsa
   * kullanıcının kimliğini, değilse `null` döner.
   */
  findUserId(accessToken: string): Promise<string | null>;
  /**
   * Auth kullanıcısını kalıcı olarak siler. Kullanıcının işletmesi ve ona bağlı bütün kayıtlar
   * (`businesses.owner_id → auth.users`, `on delete cascade`) veritabanında birlikte silinir.
   * Kullanıcı zaten yoksa `false` döner.
   */
  deleteUser(userId: string): Promise<boolean>;
}

/**
 * Auth çağrıları yalnızca buradadır. Kullanıcıyı silmek yönetici yetkisi ister; bu yüzden istemci
 * service_role ile çalışır (docs/SECURITY.md §2). Silinen kimlik dışarıdan alınmaz: her zaman
 * `findUserId` ile Auth sunucusunun doğruladığı belirtecin sahibidir (servis bunu garanti eder).
 */
export function createAccountRepository(
  client: DbClient = createServiceClient(),
): AccountRepository {
  return {
    async findUserId(accessToken) {
      const { data, error } = await client.auth.getUser(accessToken);
      if (error || !data.user) return null;
      return data.user.id;
    },
    async deleteUser(userId) {
      const { error } = await client.auth.admin.deleteUser(userId);
      if (!error) return true;
      if (error.status === 404) return false;
      throw new Error(`Kullanıcı silinemedi: ${error.message}`);
    },
  };
}
