import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { HarvestForm } from '../components/HarvestForm';
import { WithdrawalConflictAlert } from '../components/WithdrawalConflictAlert';
import { useHarvestForm } from '../hooks/useHarvestForm';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const harvestCreateTitle = () => t('harvest.title');

/**
 * Bal sağımı (TODO.md T3.5): tek kovan da toplu seçim de bu ekrandan kaydedilir. Sağım günü bir
 * ilacın arınma süresine denk gelirse `WithdrawalConflictAlert` açılır; kaydedilince geri dönülür.
 */
export function HarvestCreateScreen({ hiveIds }: { hiveIds: readonly string[] }) {
  const router = useRouter();
  const form = useHarvestForm(hiveIds);

  if (!form.loaded) return <View style={styles.screen} />;
  if (form.numbers.length === 0) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="beehive-off-outline"
          title={t('harvest.missingTitle')}
          message={t('harvest.missingMessage')}
        />
      </View>
    );
  }

  const submit = () => {
    if (form.submit()) router.back();
  };
  const confirm = () => {
    if (form.confirm()) router.back();
  };
  // Uyarı kapanır, bitiş ekranı açılır; dönünce "Kaydet" çakışmayı yeniden denetler.
  const enterTreatmentEnd = (id: string) => {
    form.dismissConflicts();
    router.push({ pathname: '/treatments/[id]/end', params: { id } });
  };

  return (
    <View style={styles.screen}>
      <HarvestForm
        numbers={form.numbers}
        values={form.values}
        errors={form.errors}
        failed={form.failed}
        setHarvestedOn={form.setHarvestedOn}
        setFrameCount={form.setFrameCount}
        setWeightKg={form.setWeightKg}
        setNotes={form.setNotes}
        dictation={form.dictation}
        onSubmit={submit}
      />
      <WithdrawalConflictAlert
        conflicts={form.conflicts}
        onCancel={form.dismissConflicts}
        onConfirm={confirm}
        onEnterTreatmentEnd={enterTreatmentEnd}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center' },
});
