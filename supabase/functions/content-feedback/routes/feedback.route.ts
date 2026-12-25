import { requireUser } from '../../_shared/auth/require-user.ts';
import { AppError } from '../../_shared/http/errors.ts';
import { created } from '../../_shared/http/response.ts';
import type { Router } from '../../_shared/http/router.ts';
import { parseBody } from '../../_shared/validation/parse.ts';
import {
  type ContentFeedbackService,
  createDefaultContentFeedbackService,
  feedbackInputSchema,
} from '../services/content-feedback.service.ts';

/**
 * POST /content-feedback — "Bu öneri bölgemde farklı" geri bildirimi. Kayıt kullanıcının kendi
 * oturumuyla (RLS) eklenir. Aynı `id` ile tekrar gönderim de 201 döner (kuyruktan yeniden deneme).
 * Gövde geçersizse 400, bildirim zamanı bir günden fazla ilerideyse 422.
 */
export function registerFeedbackRoute(
  app: Router,
  makeService: (
    authorization: string,
  ) => ContentFeedbackService = createDefaultContentFeedbackService,
): void {
  app.post('/', async (c) => {
    const user = requireUser(c);
    const input = await parseBody(c, feedbackInputSchema);
    const outcome = await makeService(user.authorization).record(input);
    switch (outcome.kind) {
      case 'recorded':
        return created(c, { id: outcome.id });
      case 'created_in_future':
        throw new AppError('created_in_future', 422, 'Bildirim zamanı ileride olamaz.');
    }
  });
}
