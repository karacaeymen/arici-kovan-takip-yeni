import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '../../../components/ui/BottomSheet/BottomSheet';
import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Toplu işlem çubuğu (TODO.md T2.4): seçim modunda listenin altında durur. Eylemler "Durumu
// değiştir", yan yana "Besle" (T3.4) ve "İlaçla" (T3.3), yan yana "Taşı" (T2.6) ve "QR etiket"
// (T2.7), en altta "Vazgeç".

export type BulkHiveStatus = 'active' | 'dead' | 'sold' | 'merged';

export interface BulkActionBarProps {
  selectedCount: number;
  statuses: readonly BulkHiveStatus[];
  failed: boolean;
  sheetVisible: boolean;
  onSelectAll: () => void;
  onCancel: () => void;
  onOpenStatus: () => void;
  onCloseStatus: () => void;
  onChooseStatus: (status: BulkHiveStatus) => void;
  /** Seçilenleri taşıma ekranında açar (T2.6). */
  onRelocate: () => void;
  /** Seçilenlerin QR etiket ekranını açar (T2.7). */
  onPrintLabels: () => void;
  /** Seçilenleri toplu besleme formunda açar (T3.4). */
  onFeed: () => void;
  /** Seçilenleri toplu ilaçlama formunda açar (T3.3). */
  onTreat: () => void;
}

export function BulkActionBar(props: BulkActionBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + spacing.md }]}>
      <View style={styles.header}>
        <Text accessibilityLiveRegion="polite" style={styles.count}>
          {t('hive.selection.count', { count: props.selectedCount })}
        </Text>
        <Button variant="text" label={t('hive.selection.selectAll')} onPress={props.onSelectAll} />
      </View>
      {props.failed ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {t('hive.selection.failed')}
        </Text>
      ) : null}
      <Button
        icon="swap-horizontal"
        label={t('hive.selection.changeStatus')}
        onPress={props.onOpenStatus}
        disabled={props.selectedCount === 0}
      />
      <View style={styles.pair}>
        <View style={styles.half}>
          <Button
            variant="secondary"
            icon="cup-water"
            label={t('hive.selection.feed')}
            onPress={props.onFeed}
            disabled={props.selectedCount === 0}
          />
        </View>
        <View style={styles.half}>
          <Button
            variant="secondary"
            icon="medical-bag"
            label={t('hive.selection.treat')}
            onPress={props.onTreat}
            disabled={props.selectedCount === 0}
          />
        </View>
      </View>
      <View style={styles.pair}>
        <View style={styles.half}>
          <Button
            variant="secondary"
            icon="truck-outline"
            label={t('hive.selection.relocate')}
            onPress={props.onRelocate}
            disabled={props.selectedCount === 0}
          />
        </View>
        <View style={styles.half}>
          <Button
            variant="secondary"
            icon="qrcode"
            label={t('hive.selection.printLabels')}
            onPress={props.onPrintLabels}
            disabled={props.selectedCount === 0}
          />
        </View>
      </View>
      <Button variant="text" label={t('hive.selection.cancel')} onPress={props.onCancel} />
      <BottomSheet
        visible={props.sheetVisible}
        onClose={props.onCloseStatus}
        title={t('hive.selection.sheetTitle')}
      >
        <View style={styles.options}>
          {props.statuses.map((status) => (
            <Button
              key={status}
              variant="secondary"
              label={t(`hive.status.${status}`)}
              onPress={() => props.onChooseStatus(status)}
            />
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    gap: spacing.sm,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { ...typography.bodyStrong, color: colors.text },
  error: { ...typography.captionStrong, color: colors.danger },
  options: { gap: spacing.sm },
  pair: { flexDirection: 'row', gap: spacing.sm },
  half: { flex: 1 },
});
