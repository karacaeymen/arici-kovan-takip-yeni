import { useRouter } from 'expo-router';

import { t } from '../../../i18n';
import { ApiaryForm } from '../components/ApiaryForm';
import { useCurrentBusiness } from '../hooks/useApiaries';
import { useApiaryForm } from '../hooks/useApiaryForm';
import { useClimateProfiles } from '../hooks/useClimateProfiles';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const apiaryCreateTitle = () => t('apiary.create.title');

/** Yeni arılık (TODO.md T2.2). Kaydedilince arılığın detayı açılır. */
export function ApiaryCreateScreen() {
  const router = useRouter();
  const { businessId } = useCurrentBusiness();
  const form = useApiaryForm({ mode: 'create', businessId });
  const climateOptions = useClimateProfiles();

  const submit = () => {
    const saved = form.submit();
    if (saved) router.replace({ pathname: '/apiaries/[id]', params: { id: saved.id } });
  };

  return (
    <ApiaryForm
      {...form}
      climateOptions={climateOptions}
      submitLabel={t('apiary.create.save')}
      onSubmit={submit}
    />
  );
}
