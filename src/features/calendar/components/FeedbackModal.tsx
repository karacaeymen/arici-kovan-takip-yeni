import { BottomSheet } from '../../../components/ui/BottomSheet/BottomSheet';
import { t } from '../../../i18n';

import { FeedbackConfirmation } from './FeedbackConfirmation';
import { FeedbackForm, type FeedbackFormValues } from './FeedbackForm';

// "Bu öneri bölgemde farklı" paneli (TODO.md T4.3). Yalnızca props ile çalışır: içerik kimliğini
// bilmez, seçilen nedeni ve notu `onSubmit` ile verir; ekran bunları içerik kimliğiyle birlikte
// `useContentFeedback().submit` ile servise iletir. Sonuç gelince (`sent` ya da `queued`) form
// yerine kısa bir teşekkür görünür. Panel her açılışta boş formla başlar; ekran açarken hook'un
// `reset()`'ini çağırmalıdır, yoksa önceki sonucun teşekkürü görünür.

export interface FeedbackModalProps {
  visible: boolean;
  /** Geri bildirimi verilen önerinin başlığı (ör. "İlkbahar ilk kovan kontrolü"). */
  subject?: string;
  /** Notun en fazla uzunluğu (`useContentFeedback().commentMaxLength`). */
  commentMaxLength: number;
  submitting: boolean;
  /** Gönderim sonucu; `null` iken form görünür. */
  result: 'sent' | 'queued' | null;
  /** Geri bildirim kaydedilemedi: form açık kalır, yazılanlar kaybolmaz. */
  failed: boolean;
  onSubmit: (values: FeedbackFormValues) => void;
  onClose: () => void;
}

export function FeedbackModal({
  visible,
  subject,
  commentMaxLength,
  submitting,
  result,
  failed,
  onSubmit,
  onClose,
}: FeedbackModalProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('calendar.feedback.title')}>
      {result ? (
        <FeedbackConfirmation result={result} onDone={onClose} />
      ) : (
        <FeedbackForm
          subject={subject}
          commentMaxLength={commentMaxLength}
          submitting={submitting}
          failed={failed}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      )}
    </BottomSheet>
  );
}

export type { FeedbackFormValues, FeedbackReasonOption } from './FeedbackForm';
