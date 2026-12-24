import { createUserClient, type DbClient } from '../../_shared/db/client.ts';

/** Arılığın konumu; konum girilmemişse enlem ve boylam `null`. */
export interface ApiaryLocationRow {
  id: string;
  latitude: number | null;
  longitude: number | null;
}

export interface ApiaryLocationRepository {
  /** Kullanıcının görebildiği (RLS) ve silinmemiş arılığın konumu; yoksa `null`. */
  findLocation(apiaryId: string): Promise<ApiaryLocationRow | null>;
}

/** SQL çağrıları yalnızca buradadır. İstemci kullanıcının JWT'siyle çalışır, RLS geçerlidir. */
export function createApiaryLocationRepository(client: DbClient): ApiaryLocationRepository {
  return {
    async findLocation(apiaryId) {
      const { data, error } = await client
        .from('apiaries')
        .select('id, latitude, longitude')
        .eq('id', apiaryId)
        .is('deleted_at', null)
        .maybeSingle();
      if (error) throw new Error(`apiaries okunamadı: ${error.message}`);
      return (data as ApiaryLocationRow | null) ?? null;
    },
  };
}

/** Kullanıcının `Authorization` başlığıyla çalışan repository. */
export function createUserApiaryLocationRepository(
  authorization: string,
): ApiaryLocationRepository {
  return createApiaryLocationRepository(createUserClient(authorization));
}
