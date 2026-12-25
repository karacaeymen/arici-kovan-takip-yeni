import { useRef, useState } from 'react';

import {
  FEEDBACK_COMMENT_MAX,
  type FeedbackContent,
  type FeedbackReason,
} from '../../../domain/reference/content-feedback';
import { getContentFeedbackService } from '../../../services/reference';

// İçerik geri bildirimi (TODO.md T4.3): Screen → hook → ContentFeedbackService.submit().
// Ekran "Bu öneri bölgemde farklı"ya basılan önerinin kimliğini (`content`) ve formun
// değerlerini verir. Bağlantı yoksa servis hata vermez, geri bildirimi kuyruğa alır (`queued`);
// hata yalnızca kaydedilemeyen geri bildirimde olur (`failed`). Ekran paneli her açtığında
// `reset()` çağırır; kapanmış bir panelin geç gelen sonucu yeni açılan panele yazılmaz.

export interface FeedbackValues {
  reason: FeedbackReason;
  comment?: string | null;
}

/** Önerinin bağlamı: arılığın iklim profili ve uygulamanın öneride gösterdiği gün. */
export interface FeedbackContext {
  climateProfileCode?: string | null;
  /** `YYYY-MM-DD`; referans öğesinde boş. */
  suggestedOn?: string | null;
}

export type FeedbackResult = 'sent' | 'queued';

export function useContentFeedback() {
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<FeedbackResult | null>(null);
  const [failed, setFailed] = useState(false);
  // Her `reset()` yeni bir tur başlatır; eski turun sonucu yok sayılır.
  const round = useRef(0);
  const running = useRef<number | null>(null);

  /** Geri bildirimi gönderir; sonucu (`sent` / `queued`) ya da kaydedilemediyse `null` döner. */
  const submit = async (
    content: FeedbackContent,
    values: FeedbackValues,
    context: FeedbackContext = {},
  ): Promise<FeedbackResult | null> => {
    const current = round.current;
    if (running.current === current) return null;
    running.current = current;
    setSubmitting(true);
    setFailed(false);
    setResult(null);
    const stillCurrent = () => round.current === current;
    try {
      const { status } = await getContentFeedbackService().submit({
        content,
        reason: values.reason,
        comment: values.comment,
        climateProfileCode: context.climateProfileCode,
        suggestedOn: context.suggestedOn,
      });
      if (stillCurrent()) setResult(status);
      return status;
    } catch {
      // Servis hatayı zaten bildirir (`withServiceErrors`); burada yalnızca form uyarılır.
      if (stillCurrent()) setFailed(true);
      return null;
    } finally {
      if (stillCurrent()) {
        running.current = null;
        setSubmitting(false);
      }
    }
  };

  /** Paneli yeni bir öneri için boşaltır. */
  const reset = () => {
    round.current += 1;
    running.current = null;
    setSubmitting(false);
    setResult(null);
    setFailed(false);
  };

  return {
    submitting,
    result,
    failed,
    commentMaxLength: FEEDBACK_COMMENT_MAX,
    submit,
    reset,
  };
}

export type ContentFeedbackView = ReturnType<typeof useContentFeedback>;
