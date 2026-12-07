import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { Chip } from '../../../components/ui/Chip/Chip';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Kovan listesinin üstü (TODO.md T2.4; tasarım v2): arama kutusu, iki sütunlu durum çipleri
// (sayılarıyla), toplam ve
// "Seç" düğmesi. Filtreleme hook'ta saf domain fonksiyonuyla yapılır; bu bileşen yalnızca gösterir.

export type HiveStatusFilterValue = 'active' | 'all' | 'dead' | 'sold' | 'merged';

export interface HiveFilterBarProps {
  query: string;
  status: HiveStatusFilterValue;
  statuses: readonly HiveStatusFilterValue[];
  counts: Record<HiveStatusFilterValue, number>;
  /** Filtreden sonra listede görünen kovan sayısı. */
  shown: number;
  /** Seçim modundayken "Seç" düğmesi gizlenir. */
  canSelect: boolean;
  onQueryChange: (query: string) => void;
  onStatusChange: (status: HiveStatusFilterValue) => void;
  onSelect: () => void;
}

export function HiveFilterBar(props: HiveFilterBarProps) {
  return (
    <View style={styles.container}>
      <TextField
        label={t('hive.filter.search')}
        placeholder={t('hive.filter.searchPlaceholder')}
        value={props.query}
        onChangeText={props.onQueryChange}
        autoCapitalize="none"
        icon="magnify"
      />
      <View style={styles.chips} accessibilityLabel={t('hive.filter.status')}>
        {props.statuses
          // Boş durumları gizle; seçili olan ve "Aktif"/"Tümü" her zaman görünür.
          .filter(
            (status) =>
              props.counts[status] > 0 ||
              status === props.status ||
              status === 'active' ||
              status === 'all',
          )
          .map((status) => (
            <View key={status} style={styles.chip}>
              <Chip
                label={t('hive.filter.chip', {
                  label: t(`hive.status.${status}`),
                  count: props.counts[status],
                })}
                selected={props.status === status}
                onPress={() => props.onStatusChange(status)}
              />
            </View>
          ))}
      </View>
      <View style={styles.footer}>
        <Text style={styles.count}>{t('hive.list.count', { count: props.shown })}</Text>
        {props.canSelect && props.shown > 0 ? (
          <Button
            variant="text"
            icon="checkbox-multiple-marked-outline"
            label={t('hive.filter.select')}
            onPress={props.onSelect}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md, marginBottom: spacing.md },
  // İki sütunlu çip ızgarası (tasarım v2): eldivenle geniş dokunma alanı.
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { flexBasis: '47%', flexGrow: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { ...typography.caption, color: colors.textMuted },
});
