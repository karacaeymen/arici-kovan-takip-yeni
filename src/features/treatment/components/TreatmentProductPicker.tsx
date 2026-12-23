import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '../../../components/ui/BottomSheet/BottomSheet';
import { ListItem } from '../../../components/ui/ListItem/ListItem';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// İlaç seçici (TODO.md T3.3): ürünler referans içerikten (T4.1–T4.2) gelir ve seçilince arınma
// süresi üründen kopyalanır. Liste henüz inmediyse ya da ilaç listede yoksa adı elle yazılır.

export interface TreatmentProductOption {
  code: string;
  name: string;
  /** İçerikte arınma süresi yoksa `null`. */
  withdrawalDays: number | null;
}

export interface TreatmentProductPickerProps {
  options: readonly TreatmentProductOption[];
  /** Seçilen ürünün kodu ya da elle yazılan ad. */
  productCode: string;
  /** Listeden seçildiyse ürünün adı; elle yazıldıysa `null`. */
  productName: string | null;
  error: 'required' | 'too_long' | null;
  onSelect: (option: TreatmentProductOption) => void;
  onTextChange: (text: string) => void;
}

const daysLabel = (option: TreatmentProductOption) =>
  option.withdrawalDays === null
    ? t('treatment.product.daysUnknown')
    : t('treatment.product.days', { days: option.withdrawalDays });

export function TreatmentProductPicker(props: TreatmentProductPickerProps) {
  const { options, productCode, productName, error } = props;
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const unavailable = options.length === 0;
  const manual = unavailable || typing || (productName === null && productCode !== '');
  const errorText = error ? t(`treatment.errors.productCode_${error}`) : null;

  const choose = (option: TreatmentProductOption) => {
    setOpen(false);
    setTyping(false);
    props.onSelect(option);
  };
  const typeName = () => {
    setOpen(false);
    setTyping(true);
    props.onTextChange('');
  };

  return (
    <View style={styles.container}>
      {manual ? (
        <TextField
          label={t('treatment.product.nameLabel')}
          placeholder={t('treatment.product.namePlaceholder')}
          hint={unavailable ? t('treatment.product.unavailable') : undefined}
          value={productCode}
          onChangeText={props.onTextChange}
          error={errorText}
          maxLength={50}
          autoCapitalize="sentences"
        />
      ) : (
        <>
          <Text style={styles.label}>{t('treatment.product.label')}</Text>
          <View style={styles.group}>
            <ListItem
              icon="bottle-tonic-plus-outline"
              title={productName ?? t('treatment.product.placeholder')}
              onPress={() => setOpen(true)}
            />
          </View>
          <Text style={errorText ? styles.error : styles.hint}>
            {errorText ?? t('treatment.product.hint')}
          </Text>
        </>
      )}
      {manual && !unavailable ? (
        <View style={styles.group}>
          <ListItem
            icon="format-list-bulleted"
            title={t('treatment.product.fromList')}
            onPress={() => setOpen(true)}
          />
        </View>
      ) : null}
      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('treatment.product.sheetTitle')}
      >
        <ScrollView style={styles.list}>
          {options.map((option) => (
            <ListItem
              key={option.code}
              title={option.name}
              subtitle={daysLabel(option)}
              icon={option.code === productCode && !manual ? 'check-circle' : 'circle-outline'}
              onPress={() => choose(option)}
            />
          ))}
          <ListItem title={t('treatment.product.manual')} icon="pencil" onPress={typeName} />
        </ScrollView>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { ...typography.captionStrong, color: colors.text },
  group: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  hint: { ...typography.caption, color: colors.textMuted },
  error: { ...typography.captionStrong, color: colors.danger },
  list: { maxHeight: 420 },
});
