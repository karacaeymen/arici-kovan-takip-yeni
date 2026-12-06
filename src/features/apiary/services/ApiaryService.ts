import type { ApiaryRepository } from '../../../data/repositories/ApiaryRepository';
import type { BusinessRepository } from '../../../data/repositories/BusinessRepository';
import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import { type Apiary, apiarySchema } from '../../../domain/entities/apiary';
import type { Clock } from '../../../lib/clock';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';
import {
  formatCoordinate,
  type ManualCoordinateError,
  parseManualCoordinates,
} from '../../../services/location/manualCoordinates';

// Arılık yönetimi (TODO.md T2.2): liste, detay, ekleme ve düzenleme. Örnek özellik: Dönem B'de
// her yeni özellik bu dosyanın düzenini izler. Form değerleri domain şemasıyla (`apiarySchema`)
// burada doğrulanır; ekran yalnızca hata türünü gösterir.

/** Formdaki konum: yok, telefondan alınmış ya da elle yazılmış (metin olarak). */
export type ApiaryLocationValue =
  | { kind: 'none' }
  | { kind: 'gps'; latitude: number; longitude: number }
  | { kind: 'manual'; latitude: string; longitude: string };

export interface ApiaryFormValues {
  name: string;
  notes: string;
  climateProfileCode: string | null;
  location: ApiaryLocationValue;
}

export type ApiaryTextError = 'required' | 'too_long';

export interface ApiaryFormErrors {
  name?: ApiaryTextError;
  notes?: ApiaryTextError;
  latitude?: ManualCoordinateError;
  longitude?: ManualCoordinateError;
}

export type ApiarySaveResult =
  { ok: true; apiary: Apiary } | { ok: false; errors: ApiaryFormErrors };

export const EMPTY_APIARY_FORM: ApiaryFormValues = {
  name: '',
  notes: '',
  climateProfileCode: null,
  location: { kind: 'none' },
};

/** Kayıtlı arılığı düzenleme formuna çevirir. */
export function toFormValues(apiary: Apiary): ApiaryFormValues {
  const { latitude, longitude, locationSource } = apiary;
  let location: ApiaryLocationValue = { kind: 'none' };
  if (latitude !== null && longitude !== null) {
    location =
      locationSource === 'manual'
        ? {
            kind: 'manual',
            latitude: formatCoordinate(latitude),
            longitude: formatCoordinate(longitude),
          }
        : { kind: 'gps', latitude, longitude };
  }
  return {
    name: apiary.name,
    notes: apiary.notes ?? '',
    climateProfileCode: apiary.climateProfileCode,
    location,
  };
}

type ApiaryFields = Pick<
  Apiary,
  'name' | 'notes' | 'climateProfileCode' | 'latitude' | 'longitude' | 'locationSource'
>;

type FieldsResult = { ok: true; fields: ApiaryFields } | { ok: false; errors: ApiaryFormErrors };

type LocationFields = Pick<Apiary, 'latitude' | 'longitude' | 'locationSource'>;
const NO_LOCATION: LocationFields = { latitude: null, longitude: null, locationSource: null };

function locationFields(
  location: ApiaryLocationValue,
): { value: LocationFields } | { errors: ApiaryFormErrors } {
  if (location.kind === 'gps') {
    const { latitude, longitude } = location;
    return { value: { latitude, longitude, locationSource: 'gps' } };
  }
  const manual = location.kind === 'manual' ? parseManualCoordinates(location) : null;
  if (manual === null) return { value: NO_LOCATION };
  if (!manual.ok) return { errors: manual.errors };
  const { latitude, longitude } = manual.coordinates;
  return { value: { latitude, longitude, locationSource: 'manual' } };
}

export interface ApiaryServiceDeps {
  apiaries: Pick<ApiaryRepository, 'create' | 'update' | 'watchByBusiness' | 'watchById'>;
  businesses: Pick<BusinessRepository, 'watchByOwner'>;
  hives: Pick<HiveRepository, 'watchByApiary'>;
  createId: () => string;
  clock: Clock;
}

export function createApiaryService(deps: ApiaryServiceDeps) {
  /** Form değerlerini domain şemasıyla doğrular; geçerliyse kaydedilecek alanları verir. */
  function validate(id: string, businessId: string, values: ApiaryFormValues): FieldsResult {
    const location = locationFields(values.location);
    const errors: ApiaryFormErrors = 'errors' in location ? { ...location.errors } : {};
    const now = deps.clock.now().toISOString();
    const parsed = apiarySchema.safeParse({
      id,
      businessId,
      name: values.name,
      notes: values.notes,
      climateProfileCode: values.climateProfileCode,
      ...('value' in location ? location.value : NO_LOCATION),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        const kind: ApiaryTextError = issue.code === 'too_big' ? 'too_long' : 'required';
        if (field === 'name' || field === 'notes') errors[field] ??= kind;
        else throw new Error(`Arılık doğrulanamadı: ${String(field)} (${issue.code})`);
      }
    }
    if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };
    const { name, notes, climateProfileCode, latitude, longitude, locationSource } = parsed.data;
    return {
      ok: true,
      fields: { name, notes, climateProfileCode, latitude, longitude, locationSource },
    };
  }

  // Canlı sorgular sarılmaz: `withServiceErrors` thenable sonucu Promise'e çevirir ve
  // `useLiveQuery`'nin ihtiyaç duyduğu sorgu bilgisi kaybolur.
  const queries = {
    /** Kullanıcının işletmesi (arılıklar bu işletmeye bağlanır). */
    watchBusinesses: (ownerId: string) => deps.businesses.watchByOwner(ownerId),
    /** İşletmenin arılıkları, ada göre. */
    watchApiaries: (businessId: string) => deps.apiaries.watchByBusiness(businessId),
    /** Tek arılık (silinmişse boş liste). */
    watchApiary: (id: string) => deps.apiaries.watchById(id),
    /** Arılıktaki kovanlar, numaraya göre (T2.3). */
    watchHives: (apiaryId: string) => deps.hives.watchByApiary(apiaryId),
  };

  const commands = withServiceErrors(
    {
      create(businessId: string, values: ApiaryFormValues): ApiarySaveResult {
        const id = deps.createId();
        const result = validate(id, businessId, values);
        if (!result.ok) return result;
        return { ok: true, apiary: deps.apiaries.create({ id, businessId, ...result.fields }) };
      },

      update(
        apiary: Pick<Apiary, 'id' | 'businessId'>,
        values: ApiaryFormValues,
      ): ApiarySaveResult {
        const result = validate(apiary.id, apiary.businessId, values);
        if (!result.ok) return result;
        return { ok: true, apiary: deps.apiaries.update(apiary.id, result.fields) };
      },
    },
    { feature: 'apiary' },
  );

  return { ...queries, ...commands };
}

export type ApiaryService = ReturnType<typeof createApiaryService>;
