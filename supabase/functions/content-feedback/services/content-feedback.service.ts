import { z } from 'zod';

import { type Clock, systemClock } from '../../_shared/clock.ts';
import {
  createUserFeedbackRepository,
  type FeedbackRepository,
} from '../repositories/feedback.repository.ts';

// İçerik geri bildirimi (TODO.md T4.3): "Bu öneri bölgemde farklı". İstemci kaydı çevrimdışıyken
// kuyruğa alır ve sonra gönderir; `id` istemcide üretildiği için tekrar gönderim ikinci kayıt açmaz.
// Biçim kuralları istemcideki `src/domain/reference/content-feedback.ts` ve migration ile aynıdır.

const ruleIdPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const referenceKeyPattern = /^[a-z][a-z0-9_]{1,62}:[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;
const referenceCodePattern = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;

/** Bildirim zamanı en fazla bu kadar ileride olabilir (telefon saati kayabilir). */
export const MAX_CLOCK_SKEW_MS = 24 * 60 * 60 * 1000;

/** `POST /content-feedback` gövdesi. */
export const feedbackInputSchema = z
  .object({
    id: z.uuid(),
    contentType: z.enum(['rule', 'reference_item']),
    contentKey: z.string().min(1).max(114),
    reason: z.enum(['too_early', 'too_late', 'not_applicable', 'other']),
    comment: z.string().trim().min(1).max(500).nullable().default(null),
    climateProfileCode: z.string().max(50).regex(referenceCodePattern).nullable().default(null),
    suggestedOn: z.iso.date().nullable().default(null),
    createdAt: z.iso.datetime({ offset: true }),
  })
  .refine(
    (input) =>
      input.contentType === 'rule'
        ? input.contentKey.length <= 50 && ruleIdPattern.test(input.contentKey)
        : referenceKeyPattern.test(input.contentKey),
    { path: ['contentKey'], message: 'İçerik anahtarı içerik türüne uymuyor' },
  );

export type FeedbackInput = z.infer<typeof feedbackInputSchema>;

export type FeedbackOutcome = { kind: 'recorded'; id: string } | { kind: 'created_in_future' };

export interface ContentFeedbackService {
  record(input: FeedbackInput): Promise<FeedbackOutcome>;
}

export function createContentFeedbackService(deps: {
  repository: FeedbackRepository;
  clock: Clock;
}): ContentFeedbackService {
  return {
    async record(input) {
      if (Date.parse(input.createdAt) > deps.clock.now().getTime() + MAX_CLOCK_SKEW_MS) {
        return { kind: 'created_in_future' };
      }
      await deps.repository.insert({
        id: input.id,
        content_type: input.contentType,
        content_key: input.contentKey,
        reason: input.reason,
        comment: input.comment,
        climate_profile_code: input.climateProfileCode,
        suggested_on: input.suggestedOn,
        created_at: input.createdAt,
      });
      return { kind: 'recorded', id: input.id };
    },
  };
}

/** Kullanıcının oturumuyla kurulan servis (route bunu kullanır). */
export function createDefaultContentFeedbackService(authorization: string): ContentFeedbackService {
  return createContentFeedbackService({
    repository: createUserFeedbackRepository(authorization),
    clock: systemClock,
  });
}
