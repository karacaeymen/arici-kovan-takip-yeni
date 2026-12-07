import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import {
  dictationFieldProps,
  type FieldDictation,
} from '../../../components/ui/TextField/dictation';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

import { type ApiaryLocationFieldProps, ApiaryLocationField } from './ApiaryLocationField';
import { type ClimateOption, ClimateProfilePicker } from './ClimateProfilePicker';

// Arılık ekleme ve düzenleme formu (TODO.md T2.2). İki ekran da bu bileşeni kullanır; değerler,
// hata türleri ve eylemler `useApiaryForm`'dan props ile gelir. Kaydet düğmesi altta sabittir.

export interface ApiaryFormProps {
  values: { name: string; notes: string; climateProfileCode: string | null };
  errors: {
    name?: 'required' | 'too_long';
    notes?: 'required' | 'too_long';
    latitude?: ApiaryLocationFieldProps['latitudeError'];
    longitude?: ApiaryLocationFieldProps['longitudeError'];
  };
  failed: boolean;
  ready: boolean;
  setName: (name: string) => void;
  setNotes: (notes: string) => void;
  /** Not alanına sesle yazma; yoksa mikrofon gösterilmez. */
  dictation?: FieldDictation;
  setClimateProfile: (code: string | null) => void;
  location: Omit<ApiaryLocationFieldProps, 'latitudeError' | 'longitudeError'>;
  climateOptions: ClimateOption[];
  submitLabel: string;
  onSubmit: () => void;
}

export function ApiaryForm(props: ApiaryFormProps) {
  const { values, errors } = props;
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          label={t('apiary.form.name')}
          placeholder={t('apiary.form.namePlaceholder')}
          value={values.name}
          onChangeText={props.setName}
          error={errors.name ? t(`apiary.errors.name_${errors.name}`) : null}
          autoCapitalize="words"
          maxLength={120}
        />
        <ApiaryLocationField
          {...props.location}
          latitudeError={errors.latitude}
          longitudeError={errors.longitude}
        />
        <ClimateProfilePicker
          options={props.climateOptions}
          value={values.climateProfileCode}
          onChange={props.setClimateProfile}
        />
        <TextField
          label={t('apiary.form.notes')}
          placeholder={t('apiary.form.notesPlaceholder')}
          {...dictationFieldProps(props.dictation, t('apiary.form.notesHint'))}
          value={values.notes}
          onChangeText={props.setNotes}
          error={errors.notes ? t(`apiary.errors.notes_${errors.notes}`) : null}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {props.failed ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {t('apiary.errors.unknown')}
          </Text>
        ) : null}
        <Button
          label={props.submitLabel}
          icon="check"
          onPress={props.onSubmit}
          disabled={!props.ready}
        />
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
