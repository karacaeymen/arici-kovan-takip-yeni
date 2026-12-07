import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { SegmentedChoice } from '../../../components/ui/SegmentedChoice/SegmentedChoice';
import {
  dictationFieldProps,
  type FieldDictation,
} from '../../../components/ui/TextField/dictation';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

import type { QueenBadgeColor } from './QueenBadge';
import type { QueenEndReasonValue, QueenOriginValue } from './QueenHistoryItem';

// Kraliçe ekleme / değiştirme formu (TODO.md T2.5). Değerler, hata türleri ve eylemler
// `useQueenForm`'dan props ile gelir; kaydet ve vazgeç düğmeleri altta sabittir.

const ORIGINS: readonly QueenOriginValue[] = ['own_rearing', 'purchased', 'swarm', 'unknown'];
const END_REASONS: readonly QueenEndReasonValue[] = ['replaced', 'died', 'swarmed', 'unknown'];

export interface QueenFormProps {
  values: {
    birthYear: string;
    isMarked: boolean;
    origin: QueenOriginValue;
    introducedOn: string;
    notes: string;
    previousEndReason: QueenEndReasonValue;
  };
  errors: {
    birthYear?: 'invalid' | 'future' | 'too_old';
    introducedOn?: 'invalid' | 'future' | 'before_current';
    notes?: 'too_long';
  };
  failed: boolean;
  ready: boolean;
  /** Kovanda kraliçe var: önceki kraliçeye ne olduğu sorulur. */
  hasCurrent: boolean;
  /** Bu yıl doğan kraliçelerin rengi (ipucu). */
  thisYearColor: QueenBadgeColor;
  setBirthYear: (value: string) => void;
  setMarked: (value: boolean) => void;
  setOrigin: (value: QueenOriginValue) => void;
  setIntroducedOn: (value: string) => void;
  setNotes: (value: string) => void;
  /** Not alanına sesle yazma; yoksa mikrofon gösterilmez. */
  dictation?: FieldDictation;
  setPreviousEndReason: (value: QueenEndReasonValue) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function QueenForm(props: QueenFormProps) {
  const { values, errors } = props;
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {props.hasCurrent ? (
          <SegmentedChoice
            label={t('queen.form.previousEndReason')}
            options={END_REASONS.map((value) => ({ value, label: t(`queen.endReason.${value}`) }))}
            value={values.previousEndReason}
            onChange={(value) => value && props.setPreviousEndReason(value)}
          />
        ) : null}
        <TextField
          label={t('queen.form.birthYear')}
          hint={t('queen.form.birthYearHint', {
            color: t(`queen.color.${props.thisYearColor}`).toLocaleLowerCase('tr'),
          })}
          value={values.birthYear}
          onChangeText={props.setBirthYear}
          error={errors.birthYear ? t(`queen.errors.birthYear_${errors.birthYear}`) : null}
          keyboardType="number-pad"
          maxLength={4}
        />
        <SegmentedChoice
          label={t('queen.form.marked')}
          options={[
            { value: 'yes', label: t('queen.form.markedYes') },
            { value: 'no', label: t('queen.form.markedNo') },
          ]}
          value={values.isMarked ? 'yes' : 'no'}
          onChange={(value) => value && props.setMarked(value === 'yes')}
        />
        <SegmentedChoice
          label={t('queen.form.origin')}
          options={ORIGINS.map((value) => ({ value, label: t(`queen.origin.${value}`) }))}
          value={values.origin}
          onChange={(value) => value && props.setOrigin(value)}
        />
        <TextField
          label={t('queen.form.introducedOn')}
          hint={t('queen.form.introducedOnHint')}
          value={values.introducedOn}
          onChangeText={props.setIntroducedOn}
          error={errors.introducedOn ? t(`queen.errors.introducedOn_${errors.introducedOn}`) : null}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        <TextField
          label={t('queen.form.notes')}
          placeholder={t('queen.form.notesPlaceholder')}
          {...dictationFieldProps(props.dictation)}
          value={values.notes}
          onChangeText={props.setNotes}
          error={errors.notes ? t(`queen.errors.notes_${errors.notes}`) : null}
          autoCapitalize="sentences"
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {props.failed ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {t('queen.errors.unknown')}
          </Text>
        ) : null}
        <Button
          label={t('queen.form.save')}
          icon="check"
          onPress={props.onSubmit}
          disabled={!props.ready}
        />
        <Button variant="secondary" label={t('queen.form.cancel')} onPress={props.onCancel} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.screen, gap: spacing.xl },
  dock: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  error: { ...typography.captionStrong, color: colors.danger },
});
