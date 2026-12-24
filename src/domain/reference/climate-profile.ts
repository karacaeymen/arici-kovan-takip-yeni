import { z } from 'zod';

import {
  monthRangeSchema,
  monthSchema,
  reviewStatusSchema,
  sourcesSchema,
} from './reference-fields';

// İklim profili (TODO.md T4.2): referans tablosu `climate_profiles`'ın bir öğesinin `data`'sı.
// Arıcılık takviminin aylarını bölgeye göre kaydırmak için kullanılır (T4.5 kuralları). Kaynak:
// `docs/icerik/iklim_profilleri.csv`; ilin hangi profile bağlı olduğu
// (`docs/icerik/il_profil_eslesmesi.csv`) her profilin `provinces` listesindedir. Bilinmeyen ay
// `null` ya da boş listedir; tahmin yapılmaz.

/** Profile bağlı il. Eşleşmenin kendi kaynağı ve inceleme durumu vardır. */
export const climateProfileProvinceSchema = z.object({
  /** İki haneli plaka kodu (`01`–`81`). */
  plate: z.string().regex(/^(?:0[1-9]|[1-7]\d|8[01])$/, { error: 'Geçersiz plaka kodu' }),
  name: z.string().min(1),
  sources: sourcesSchema,
  reviewStatus: reviewStatusSchema,
});
export type ClimateProfileProvince = z.infer<typeof climateProfileProvinceSchema>;

export const climateProfileSchema = z.object({
  /** Ekranda görünen ad (iklim bölgesi seçicisi bunu gösterir). */
  name: z.string().min(1),
  /** Profilin kapsadığı yer, metin olarak. */
  regionDescription: z.string().min(1),
  /** İl merkezlerindeki Köppen sınıfları (MGM, 1991–2020; ör. `Csa`). */
  koppenClasses: z.array(z.string().regex(/^[A-E][A-Za-z]{1,2}$/)).min(1),
  /** Kovanın açılmadığı, kek verilen dönem. */
  criticalSpringMonths: z.array(monthRangeSchema),
  /** İlk kovan kontrolünün yapılabileceği ay. */
  firstInspectionMonth: monthSchema.nullable(),
  /** Esas nektar/salgı akımı; bu dönemde ilaç ve şurup verilmez. */
  mainFlowMonths: z.array(monthRangeSchema),
  /** Sonbahar beslemesi ve kışa hazırlığın başladığı ay. */
  autumnCareStartMonth: monthSchema.nullable(),
  winteringStartMonth: monthSchema.nullable(),
  /** İlkbaharda son donun tipik görüldüğü ay. */
  typicalLastFrostMonth: monthSchema.nullable(),
  /** Değerlerin nereden geldiği ve sınırlamaları. */
  notes: z.string().min(1).nullable(),
  provinces: z.array(climateProfileProvinceSchema),
  sources: sourcesSchema,
  reviewStatus: reviewStatusSchema,
});
export type ClimateProfile = z.infer<typeof climateProfileSchema>;

/** Kodu ve içeriğiyle profil (referans öğesi `{ code, data }`'dan). */
export interface ClimateProfileEntry {
  code: string;
  data: Pick<ClimateProfile, 'provinces'>;
}

const normalizeProvince = (name: string) => name.trim().toLocaleLowerCase('tr-TR');

/**
 * İlin bağlı olduğu profil; il adı (büyük/küçük harf fark etmez) ya da plaka koduyla aranır.
 * Bulunamazsa `null`.
 */
export function findProfileForProvince<T extends ClimateProfileEntry>(
  profiles: readonly T[],
  province: string,
): T | null {
  const wanted = normalizeProvince(province);
  return (
    profiles.find((profile) =>
      profile.data.provinces.some(
        (p) => p.plate === wanted || normalizeProvince(p.name) === wanted,
      ),
    ) ?? null
  );
}
