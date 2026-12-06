import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '../../../components/ui/BottomSheet/BottomSheet';
import { ListItem } from '../../../components/ui/ListItem/ListItem';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// İklim bölgesi seçici (TODO.md T2.2): seçenekler referans içerikten (T4.1–T4.2) gelir.
// Liste henüz inmediyse seçici kapalıdır ve nedenini söyler; alan isteğe bağlıdır.

export interface ClimateOption {
  code: string;
  label: string;
}

export interface ClimateProfilePickerProps {
  options: ClimateOption[];
  value: string | null;
  onChange: (code: string | null) => void;
  disabled?: boolean;
}

export function ClimateProfilePicker({
  options,
  value,
  onChange,
  disabled,
}: ClimateProfilePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.code === value);
  // Seçili kod listede yoksa (içerik değişti) kod gösterilir; değer kaybolmaz.
  const current = selected?.label ?? value ?? t('apiary.climate.placeholder');
  const unavailable = options.length === 0;

  const choose = (code: string | null) => {
    setOpen(false);
    onChange(code);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('apiary.climate.label')}</Text>
      <View style={styles.group}>
        <ListItem
          icon="weather-partly-snowy-rainy"
          title={current}
          onPress={() => setOpen(true)}
          disabled={disabled || unavailable}
        />
      </View>
      <Text style={styles.hint}>
        {unavailable ? t('apiary.climate.unavailable') : t('apiary.climate.hint')}
      </Text>
      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('apiary.climate.sheetTitle')}
      >
        <ScrollView style={styles.list}>
          {options.map((option) => (
            <ListItem
              key={option.code}
              title={option.label}
              icon={option.code === value ? 'check-circle' : 'circle-outline'}
              onPress={() => choose(option.code)}
            />
          ))}
          <ListItem title={t('apiary.climate.none')} icon="close" onPress={() => choose(null)} />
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
  list: { maxHeight: 420 },
});
