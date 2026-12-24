import { z } from 'zod';

import { calendarDateSchema } from '../shared/timestamps';

import { isVerified, reviewStatusSchema, sourcesSchema } from './reference-fields';

// İlaç ürünü (TODO.md T4.2): referans tablosu `treatment_products`'ın bir öğesinin `data`'sı.
// Kaynak: `docs/icerik/ilac_urunleri.csv` (HBS'de "Hedef Türler: Arı" ürünleri). İlaçlama
// formu (T3.3) adı `name`'den, arınma süresini `withdrawalDays`'ten alır.
//
// İlaç verisi tavsiye değildir: doz, süre ve arınma bilgisi kutudaki prospektüs ve veteriner
// hekimin talimatıyla karşılaştırılmadan doğrudan gösterilmemelidir. Etikette olmayan değer
// `null`'dur (tahmin yapılmaz); `reviewStatus` `verified` değilse değerler kopyadan ya da
// türetilmiştir.

/** Gün aralığı (iki uç dahil); etiket tek değer veriyorsa `min = max`. */
export const dayRangeSchema = z
  .object({ min: z.int().min(1).max(365), max: z.int().min(1).max(365) })
  .refine((range) => range.min <= range.max, { error: 'En az süre en çoktan büyük olamaz' });

export const treatmentProductSchema = z.object({
  /** HBS'deki ticari ad (ilaçlama formunda görünen). */
  name: z.string().min(1),
  /** Etken madde ve şerit başına miktar. */
  activeIngredient: z.string().min(1),
  /** Pazarlama izni sahibi. */
  licenseHolder: z.string().min(1),
  /** Pazarlama izni numarası (ÜÖÖ bölüm 8). */
  licenseNumber: z.string().min(1).nullable(),
  /** İznin ilk verilme ya da yenilenme günü (ÜÖÖ bölüm 9). */
  licenseDate: calendarDateSchema.nullable(),
  /** Şerit, tütsü kağıdı vb. */
  applicationMethod: z.string().min(1),
  /** Etiketteki doz, kısa cümlelerle. */
  doseText: z.string().min(1).nullable(),
  /** Şeridin kovanda kalma süresi (gün; "4-6 hafta" → 28–42). */
  treatmentDays: dayRangeSchema.nullable(),
  /** Etiketteki dış sıcaklık sınırı (°C). */
  minOutdoorTempC: z.number().min(-30).max(50).nullable(),
  maxOutdoorTempC: z.number().min(-30).max(50).nullable(),
  /** Ballık takılıyken kullanılabilir mi: `no` = etiket bal akımında ya da ballıkla yasaklıyor. */
  usableWithHoneySupers: z.enum(['yes', 'no', 'per_label']).nullable(),
  /** Tedavinin bal akımından kaç gün önce bitmesi gerektiği (gün olarak yazan etiket yok). */
  finishBeforeFlowDays: z.int().min(0).max(365).nullable(),
  /** Bal için arınma süresi (gün); etiket gün vermiyorsa `null` (arıcı etiketten elle girer). */
  withdrawalDays: z.int().min(0).max(365).nullable(),
  /** Arınma ve zamanlamayla ilgili etiket koşulları, kısa cümlelerle. */
  withdrawalNote: z.string().min(1).nullable(),
  /** `true` belgede "veteriner hekim reçetesiyle satılır" yazıyorsa; belgede yazmıyorsa `null`. */
  prescriptionRequired: z.boolean().nullable(),
  sources: sourcesSchema,
  reviewStatus: reviewStatusSchema,
});
export type TreatmentProduct = z.infer<typeof treatmentProductSchema>;

/**
 * Ürünün arınma süresi kayda doğrudan önerilebilir mi: süre etikette yazılı ve satır birincil
 * kaynakta doğrulanmış. Değilse arıcı süreyi kutudaki etiketten kendisi girmelidir.
 */
export function hasVerifiedWithdrawal(
  product: Pick<TreatmentProduct, 'withdrawalDays' | 'reviewStatus'>,
): boolean {
  return product.withdrawalDays !== null && isVerified(product);
}
