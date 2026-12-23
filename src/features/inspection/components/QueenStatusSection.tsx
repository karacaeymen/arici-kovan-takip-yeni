import { StyleSheet, View } from 'react-native';

import { SegmentedChoice } from '../../../components/ui/SegmentedChoice/SegmentedChoice';
import { t } from '../../../i18n';
import { spacing } from '../../../theme';

// Kraliçe durumu ve koloni huyu (TODO.md T3.1). İkisi de isteğe bağlı; seçili seçeneğe yeniden
// basmak seçimi kaldırır.

export type QueenStatusValue = 'seen' | 'eggs_seen' | 'not_seen' | 'queenless';
export type TemperamentValue = 'calm' | 'nervous' | 'aggressive';

const STATUSES: readonly QueenStatusValue[] = ['seen', 'eggs_seen', 'not_seen', 'queenless'];
const TEMPERAMENTS: readonly TemperamentValue[] = ['calm', 'nervous', 'aggressive'];

export interface QueenStatusSectionProps {
  queenStatus: QueenStatusValue | null;
  temperament: TemperamentValue | null;
  onQueenStatusChange: (value: QueenStatusValue | null) => void;
  onTemperamentChange: (value: TemperamentValue | null) => void;
}

export function QueenStatusSection(props: QueenStatusSectionProps) {
  return (
    <View style={styles.section}>
      <SegmentedChoice
        label={t('inspection.queen.title')}
        options={STATUSES.map((value) => ({ value, label: t(`inspection.queen.${value}`) }))}
        value={props.queenStatus}
        onChange={props.onQueenStatusChange}
        allowDeselect
      />
      <SegmentedChoice
        label={t('inspection.temperament.title')}
        options={TEMPERAMENTS.map((value) => ({
          value,
          label: t(`inspection.temperament.${value}`),
        }))}
        value={props.temperament}
        onChange={props.onTemperamentChange}
        allowDeselect
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xl },
});
