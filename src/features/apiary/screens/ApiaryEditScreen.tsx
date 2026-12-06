import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors } from '../../../theme';
import { ApiaryForm } from '../components/ApiaryForm';
import { useApiary } from '../hooks/useApiaries';
import { useApiaryForm } from '../hooks/useApiaryForm';
import { useClimateProfiles } from '../hooks/useClimateProfiles';

export const apiaryEditTitle = () => t('apiary.edit.title');

/** Arılığı düzenleme (TODO.md T2.2): eklemeyle aynı form. Kaydedilince detaya dönülür. */
export function ApiaryEditScreen({ id }: { id: string }) {
  const router = useRouter();
  const { loaded, apiary } = useApiary(id);
  const form = useApiaryForm({ mode: 'edit', apiary });
  const climateOptions = useClimateProfiles();

  if (loaded && !apiary) {
    return (
      <View style={styles.missing}>
        <EmptyState
          icon="map-marker-question-outline"
          title={t('apiary.detail.notFoundTitle')}
          message={t('apiary.detail.notFoundMessage')}
        />
      </View>
    );
  }

  const submit = () => {
    if (form.submit()) router.back();
  };

  return (
    <ApiaryForm
      {...form}
      climateOptions={climateOptions}
      submitLabel={t('apiary.edit.save')}
      onSubmit={submit}
    />
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, justifyContent: 'center', backgroundColor: colors.background },
});
