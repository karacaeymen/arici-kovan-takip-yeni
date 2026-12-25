import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import {
  SegmentedChoice,
  type SegmentedOption,
} from '../../../components/ui/SegmentedChoice/SegmentedChoice';
import { FieldMessage } from '../../../components/ui/TextField/FieldMessage';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// İçerik geri bildirimi formu (TODO.md T4.3): neden (zorunlu) ve isteğe bağlı not. Formun durumu
// yalnızca burada tutulur; panel her açılışta boş başlar, gönderilemezse yazılanlar kalır.
// Gönderim sürerken alanlar kilitlenir ama "Vazgeç" açık kalır: geri bildirim gönderilmeden önce
// telefona yazıldığı için paneli kapatmak onu kaybettirmez. Klavye açılınca içerik kayar (iOS).

export type FeedbackReasonOption = 'too_early' | 'too_late' | 'not_applicable' | 'other';

export interface FeedbackFormValues {
  reason: FeedbackReasonOption;
  /** Arıcının notu; boş olabilir. */
  comment: string;
}

export interface FeedbackFormProps {
  /** Geri bildirimi verilen önerinin başlığı. */
  subject?: string;
  commentMaxLength: number;
  submitting: boolean;
  failed: boolean;
  onSubmit: (values: FeedbackFormValues) => void;
  onCancel: () => void;
}

const REASONS: readonly FeedbackReasonOption[] = [
  'too_early',
  'too_late',
  'not_applicable',
  'other',
];

/** Kalan karakter sayısı bu kadar ya da daha azsa gösterilir (her tuşta okunmasın). */
const SHOW_REMAINING_FROM = 50;

export function FeedbackForm({
  subject,
  commentMaxLength,
  submitting,
  failed,
  onSubmit,
  onCancel,
}: FeedbackFormProps) {
  const [reason, setReason] = useState<FeedbackReasonOption | null>(null);
  const [comment, setComment] = useState('');
  const options: SegmentedOption<FeedbackReasonOption>[] = REASONS.map((value) => ({
    value,
    label: t(`calendar.feedback.reasons.${value}`),
  }));
  const remaining = commentMaxLength - comment.length;
  const submit = () => {
    if (reason !== null) onSubmit({ reason, comment });
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.body}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {subject ? (
        <Text style={styles.subject}>{t('calendar.feedback.subject', { title: subject })}</Text>
      ) : null}
      <SegmentedChoice
        label={t('calendar.feedback.reasonLabel')}
        options={options}
        value={reason}
        onChange={setReason}
        disabled={submitting}
      />
      <TextField
        label={t('calendar.feedback.commentLabel')}
        placeholder={t('calendar.feedback.commentPlaceholder')}
        hint={
          remaining <= SHOW_REMAINING_FROM
            ? t('calendar.feedback.commentRemaining', { count: remaining })
            : t('calendar.feedback.commentHint', { max: commentMaxLength })
        }
        value={comment}
        onChangeText={setComment}
        maxLength={commentMaxLength}
        editable={!submitting}
      />
      <Text style={styles.privacy}>{t('calendar.feedback.privacy')}</Text>
      {failed ? <FieldMessage error={t('calendar.feedback.failed')} /> : null}
      <View style={styles.actions}>
        <Button
          label={t('calendar.feedback.send')}
          icon="send"
          onPress={submit}
          disabled={reason === null}
          loading={submitting}
        />
        <Button variant="text" label={t('common.cancel')} onPress={onCancel} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Yazı alanının odak halkası ve düğme gölgesi kaydırma alanının kenarında kesilmesin.
  scroll: { marginHorizontal: -spacing.xs },
  body: { gap: spacing.md, paddingHorizontal: spacing.xs, paddingBottom: spacing.xs },
  subject: { ...typography.bodyStrong, color: colors.text },
  privacy: { ...typography.caption, color: colors.textMuted },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
