import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, MIN_TOUCH_SIZE, PRESS_SCALE, radius, spacing, typography } from '../../../theme';

// Dışa aktarmada arılık süzgeci (TODO.md T6.6): en üstte "Tüm arılıklar", altında işletmenin
// arılıkları; radyo düğmesi olarak. Kovanın bugünkü arılığına göre süzülür (servis notu).

export interface ExportApiaryOption {
  id: string;
  name: string;
}

export interface ExportApiaryPickerProps {
  options: readonly ExportApiaryOption[];
  /** `null`: tüm arılıklar. */
  value: string | null;
  onChange: (apiaryId: string | null) => void;
  disabled?: boolean;
}

export function ExportApiaryPicker({
  options,
  value,
  onChange,
  disabled,
}: ExportApiaryPickerProps) {
  const rows: { id: string | null; name: string }[] = [
    { id: null, name: t('settings.export.allApiaries') },
    ...options,
  ];
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('settings.export.apiary')}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('settings.export.apiary')}
        style={styles.group}
      >
        {rows.map((row, index) => {
          const checked = row.id === value;
          return (
            <Pressable
              key={row.id ?? 'all'}
              accessibilityRole="radio"
              accessibilityLabel={row.name}
              accessibilityState={{ checked, disabled: disabled === true }}
              disabled={disabled}
              onPress={() => onChange(row.id)}
              style={({ pressed }) => [
                styles.row,
                index > 0 && styles.divider,
                checked && styles.checked,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name={checked ? 'radiobox-marked' : 'radiobox-blank'}
                size={26}
                color={disabled ? colors.textDisabled : colors.secondary}
              />
              <Text style={[styles.name, disabled && styles.disabled]} numberOfLines={2}>
                {row.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { ...typography.bodyStrong, color: colors.text },
  group: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  row: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  checked: { backgroundColor: colors.primarySoft },
  pressed: { transform: [{ scale: PRESS_SCALE }] },
  name: { ...typography.bodyStrong, color: colors.text, flex: 1 },
  disabled: { color: colors.textDisabled },
});
