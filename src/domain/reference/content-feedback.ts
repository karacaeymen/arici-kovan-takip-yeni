import { z } from 'zod';

import { ruleIdSchema } from '../calendar/Recommendation';
import { idSchema } from '../shared/ids';
import { calendarDateSchema, timestampSchema } from '../shared/timestamps';

import { referenceCodeSchema } from './reference-fields';

// İçerik geri bildirimi (TODO.md T4.3): "Bu öneri bölgemde farklı". Arıcı bir kural önerisinin
// ya da referans içerik öğesinin kendi bölgesine uymadığını bildirir. Kayıt `content-feedback`
// Edge Function'ına gider; biçim kuralları oradaki şema ve migration ile aynıdır. Konum
// gönderilmez: bölge bilgisi yalnızca arılığın iklim profili kodudur.

/** Referans tablosunun adı (`nectar_flows`); sunucudaki `reference_tables.name` biçimi. */
export const referenceTableNameSchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]{1,62}$/, { error: 'Geçersiz referans tablosu adı' });

/** Geri bildirimin konusu: bir kural önerisi ya da bir referans içerik öğesi. */
export const feedbackContentSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('rule'), ruleId: ruleIdSchema }),
  z.object({
    type: z.literal('reference_item'),
    table: referenceTableNameSchema,
    code: referenceCodeSchema,
  }),
]);
export type FeedbackContent = z.infer<typeof feedbackContentSchema>;

/** Ne farklı: bölgede daha erken / daha geç yapılıyor, bölgeye uymuyor ya da başka bir şey. */
export const feedbackReasonSchema = z.enum(['too_early', 'too_late', 'not_applicable', 'other']);
export type FeedbackReason = z.infer<typeof feedbackReasonSchema>;

export const FEEDBACK_COMMENT_MAX = 500;

/** Formdan gelen geri bildirim. Boş ya da yalnızca boşluk olan not `null` olur. */
export const contentFeedbackInputSchema = z.object({
  content: feedbackContentSchema,
  reason: feedbackReasonSchema,
  comment: z
    .string()
    .trim()
    .max(FEEDBACK_COMMENT_MAX, { error: 'Not en fazla 500 karakter olabilir' })
    .nullish()
    .transform((value) => (value ? value : null)),
  /** Arılığın iklim profili (`climate_profiles` kodu); bilinmiyorsa boş. */
  climateProfileCode: referenceCodeSchema.nullish().transform((value) => value ?? null),
  /** Uygulamanın öneride gösterdiği gün; referans öğesinde boş. */
  suggestedOn: calendarDateSchema.nullish().transform((value) => value ?? null),
});
export type ContentFeedbackInput = z.input<typeof contentFeedbackInputSchema>;
export type ContentFeedback = z.output<typeof contentFeedbackInputSchema>;

/** Sunucuya giden kayıt (`POST /content-feedback` gövdesi). */
export interface ContentFeedbackPayload {
  id: string;
  contentType: FeedbackContent['type'];
  /** Kural kimliği (`spring-check`) ya da `tablo:kod` (`nectar_flows:kekik`). */
  contentKey: string;
  reason: FeedbackReason;
  comment: string | null;
  climateProfileCode: string | null;
  suggestedOn: string | null;
  createdAt: string;
}

/** İçeriğin sunucudaki anahtarı. */
export function contentKeyOf(content: FeedbackContent): string {
  return content.type === 'rule' ? content.ruleId : `${content.table}:${content.code}`;
}

/** Doğrulanmış geri bildirimi kimliği ve bildirim anıyla sunucu kaydına çevirir. */
export function toFeedbackPayload(
  feedback: ContentFeedback,
  id: string,
  createdAt: string,
): ContentFeedbackPayload {
  return {
    id: idSchema.parse(id),
    contentType: feedback.content.type,
    contentKey: contentKeyOf(feedback.content),
    reason: feedback.reason,
    comment: feedback.comment,
    climateProfileCode: feedback.climateProfileCode,
    suggestedOn: feedback.suggestedOn,
    createdAt: timestampSchema.parse(createdAt),
  };
}
