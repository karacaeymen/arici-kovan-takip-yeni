import { StyleSheet, Text, View } from 'react-native';

import { SegmentedChoice } from '../../../components/ui/SegmentedChoice/SegmentedChoice';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Besin tipi seçici (TODO.md T3.4): şurup, kek, polen keki, bal ya da başka bir besin.
// Seçim zorunludur; seçilmeden kaydedilirse altında hata yazılır.

export type FeedTypeValue = 'sugar_syrup' | 'fondant' | 'pollen_patty' | 'honey' | 'other';

export const FEED_TYPES: readonly FeedTypeValue[] = [
  'sugar_syrup',
  'fondant',
  'pollen_patty',
  'honey',
  'other',
];

export interface FeedingTypeSelectorProps {
  value: FeedTypeValue | null;
  error: 'required' | null;
  onChange: (value: FeedTypeValue) => void;
}

export function FeedingTypeSelector({ value, error, onChange }: FeedingTypeSelectorProps) {
  return (
    <View style={styles.section}>
      <SegmentedChoice
        label={t('feeding.type.label')}
        options={FEED_TYPES.map((type) => ({ value: type, label: t(`feeding.type.${type}`) }))}
        value={value}
        onChange={(next) => next && onChange(next)}
      />
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {t(`feeding.errors.feedType_${error}`)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
  error: { ...typography.captionStrong, color: colors.danger },
});
