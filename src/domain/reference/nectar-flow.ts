import { z } from 'zod';

import {
  type Month,
  monthSchema,
  monthsBetween,
  referenceCodeSchema,
  reviewStatusSchema,
  sourcesSchema,
} from './reference-fields';

// Nektar akışı (TODO.md T4.2): referans tablosu `nectar_flows`'un bir öğesinin `data`'sı. Bir
// bitkinin bir bölgedeki nektar, polen ya da salgı dönemi; aynı bitki farklı bölgelerde ayrı
// öğedir (`kestane_karadeniz`). Kaynak: `docs/icerik/nektar_akislari.csv`. Yer, profil kodları
// (`climate_profiles`) ve/veya il adlarıdır; kaynak il saydıysa il, bölge saydıysa profil yazılır.

/** `salgi`: böcek salgısı / balözü (ör. çam balı). */
export const nectarResourceTypeSchema = z.enum(['nectar', 'pollen', 'honeydew']);
export type NectarResourceType = z.infer<typeof nectarResourceTypeSchema>;

export const nectarFlowSchema = z
  .object({
    /** Bitkinin Türkçe adı (ekranda görünen). */
    name: z.string().min(1),
    /** Bilimsel ad; kaynaklarda yok, ziraat mühendisi kontrol etmeli. Belirsizse `null`. */
    scientificName: z.string().min(1).nullable(),
    resourceType: nectarResourceTypeSchema,
    /** Bitkinin bulunduğu iklim profilleri (`climate_profiles` kodları). */
    profileCodes: z.array(referenceCodeSchema),
    /** Bitkinin bulunduğu iller (ad olarak; ör. `Muğla`). */
    provinces: z.array(z.string().min(1)),
    /** Çiçeklenme ya da akımın başladığı / bittiği ay; kaynakta yoksa `null`. */
    startMonth: monthSchema.nullable(),
    endMonth: monthSchema.nullable(),
    /** Yalnızca kaynak açıkça "önemli akım" dediyse dolu. */
    importance: z.enum(['high', 'medium', 'low']).nullable(),
    /** Elde edilen balın adı (ör. `kestane balı`). */
    honeyType: z.string().min(1).nullable(),
    sources: sourcesSchema,
    reviewStatus: reviewStatusSchema,
  })
  .refine((flow) => flow.profileCodes.length + flow.provinces.length > 0, {
    error: 'Nektar akışının en az bir yeri olmalı',
    path: ['provinces'],
  });
export type NectarFlow = z.infer<typeof nectarFlowSchema>;

/**
 * Akımın ayları sırasıyla (yıl sonunu aşabilir: 11 → 2). Başlangıç ya da bitiş bilinmiyorsa
 * boş liste: aylar tahmin edilmez.
 */
export function nectarFlowMonths(flow: Pick<NectarFlow, 'startMonth' | 'endMonth'>): Month[] {
  if (flow.startMonth === null || flow.endMonth === null) return [];
  return monthsBetween(flow.startMonth, flow.endMonth);
}

/**
 * Akım, arılığın yerinde geçerli mi: arılığın profili akımın profillerinden biriyse ya da
 * arılığın ili akımın illerinden biriyse (il adında büyük/küçük harf fark etmez).
 */
export function nectarFlowAppliesTo(
  flow: Pick<NectarFlow, 'profileCodes' | 'provinces'>,
  place: { profileCode: string | null; province: string | null },
): boolean {
  if (place.profileCode !== null && flow.profileCodes.includes(place.profileCode)) return true;
  if (place.province === null) return false;
  const wanted = place.province.trim().toLocaleLowerCase('tr-TR');
  return flow.provinces.some((name) => name.toLocaleLowerCase('tr-TR') === wanted);
}
