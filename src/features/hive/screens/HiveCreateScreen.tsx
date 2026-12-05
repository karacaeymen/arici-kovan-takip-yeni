import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors } from '../../../theme';
import { HiveForm } from '../components/HiveForm';
import { useHiveApiary } from '../hooks/useHiveApiary';
import { useHiveForm } from '../hooks/useHiveForm';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const hiveCreateTitle = () => t('hive.create.title');

/** Tek kovan ekleme (TODO.md T2.3). Kaydedilince arılığa geri dönülür. */
export function HiveCreateScreen({ apiaryId }: { apiaryId: string }) {
  const router = useRouter();
  const { loaded, apiary } = useHiveApiary(apiaryId);
  const form = useHiveForm(apiary);

  if (loaded && !apiary) {
    return (
      <View style={styles.missing}>
        <EmptyState
          icon="map-marker-question-outline"
          title={t('hive.notFoundTitle')}
          message={t('hive.notFoundMessage')}
        />
      </View>
    );
  }

  const submit = () => {
    if (form.submit()) router.back();
  };

  return (
    <HiveForm
      {...form}
      apiaryName={apiary?.name ?? null}
      submitLabel={t('hive.create.save')}
      onSubmit={submit}
    />
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, justifyContent: 'center', backgroundColor: colors.background },
});
