import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '../../../components/ui/BottomSheet/BottomSheet';
import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import { colors, radius, spacing, typography } from '../../../theme';

// Arınma süresi uyarısı (TODO.md T3.5): sağım günü bir ilacın arınma süresine denk gelirse
// alttan açılır. Her satırda kovan, ilaç ve balın en erken sağılabileceği gün yazar. Vazgeçince
// kayıt yapılmaz; "Yine de kaydet" kaydı uyarı onaylanmış olarak girer. Süren ilaçlamanın
// satırında "Bitiş tarihini gir" düğmesi bitiş ekranını açar (T3.3).

export interface WithdrawalConflictItem {
  hiveNumber: number;
  treatmentId: string;
  productCode: string;
  /** Balın sağılabileceği ilk gün (`YYYY-MM-DD`); ilaçlama sürüyorsa `null`. */
  safeOn: string | null;
}

export interface WithdrawalConflictAlertProps {
  /** Çakışmalar; `null` ise uyarı kapalıdır. */
  conflicts: readonly WithdrawalConflictItem[] | null;
  onCancel: () => void;
  onConfirm: () => void;
  /** Süren ilaçlamanın bitiş ekranını açar; verilmezse düğme gösterilmez. */
  onEnterTreatmentEnd?: (treatmentId: string) => void;
}

export function WithdrawalConflictAlert({
  conflicts,
  onCancel,
  onConfirm,
  onEnterTreatmentEnd,
}: WithdrawalConflictAlertProps) {
  return (
    <BottomSheet
      visible={conflicts !== null}
      onClose={onCancel}
      title={t('harvest.conflict.title')}
    >
      <View style={styles.body}>
        <Text style={styles.message}>{t('harvest.conflict.message')}</Text>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
          {(conflicts ?? []).map((conflict, index) => (
            <View key={`${conflict.treatmentId}-${index}`} style={styles.row}>
              <MaterialCommunityIcons name="alert-outline" size={24} color={colors.warning} />
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>
                  {t('harvest.conflict.row', {
                    number: conflict.hiveNumber,
                    product: conflict.productCode,
                  })}
                </Text>
                <Text style={styles.rowDetail}>
                  {conflict.safeOn === null
                    ? t('harvest.conflict.ongoing')
                    : t('harvest.conflict.safeOn', { date: formatCalendarDate(conflict.safeOn) })}
                </Text>
                {conflict.safeOn === null && onEnterTreatmentEnd ? (
                  <Button
                    variant="secondary"
                    icon="calendar-check"
                    label={t('harvest.conflict.enterEnd')}
                    onPress={() => onEnterTreatmentEnd(conflict.treatmentId)}
                  />
                ) : null}
              </View>
            </View>
          ))}
        </ScrollView>
        <Button variant="danger" label={t('harvest.conflict.confirm')} onPress={onConfirm} />
        <Button variant="secondary" label={t('harvest.conflict.cancel')} onPress={onCancel} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  message: { ...typography.body, color: colors.text },
  /** Çok kovanlı toplu sağımda liste kayar, düğmeler görünür kalır. */
  scroll: { maxHeight: 320 },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.plate,
    backgroundColor: colors.warningBackground,
  },
  rowText: { flex: 1, gap: spacing.xs },
  rowTitle: { ...typography.bodyStrong, color: colors.text },
  rowDetail: { ...typography.body, color: colors.warning },
});
