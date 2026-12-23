import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, MIN_TOUCH_SIZE, PRESS_SCALE, radius, spacing, typography } from '../../../theme';

// Taşıma hedefi seçici (TODO.md T2.6): işletmenin arılıkları radyo düğmesi olarak. Seçilen
// kovanların hepsi zaten bir arılıktaysa o arılık "şu anki" diye işaretlenir ve seçilemez.

export interface RelocationTargetOption {
  id: string;
  name: string;
  current: boolean;
}

export interface RelocationTargetPickerProps {
  options: readonly RelocationTargetOption[];
  value: string | null;
  error: 'required' | 'same' | null;
  onChange: (id: string) => void;
}

export function RelocationTargetPicker({
  options,
  value,
  error,
  onChange,
}: RelocationTargetPickerProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('hive.relocate.target')}</Text>
      <View accessibilityRole="radiogroup" style={styles.group}>
        {options.map((option, index) => {
          const checked = option.id === value;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="radio"
              accessibilityState={{ checked, disabled: option.current }}
              accessibilityLabel={
                option.current ? `${option.name}, ${t('hive.relocate.current')}` : option.name
              }
              disabled={option.current}
              onPress={() => onChange(option.id)}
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
                color={option.current ? colors.textDisabled : colors.secondary}
              />
              <View style={styles.texts}>
                <Text style={[styles.name, option.current && styles.disabled]} numberOfLines={1}>
                  {option.name}
                </Text>
                {option.current ? (
                  <Text style={styles.current}>{t('hive.relocate.current')}</Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {t(`hive.relocate.errors.target_${error}`)}
        </Text>
      ) : null}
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
  row: {
    minHeight: MIN_TOUCH_SIZE + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  checked: { backgroundColor: colors.primarySoft },
  pressed: { transform: [{ scale: PRESS_SCALE }] },
  texts: { flex: 1 },
  name: { ...typography.bodyStrong, color: colors.text },
  disabled: { color: colors.textDisabled },
  current: { ...typography.caption, color: colors.textMuted },
  error: { ...typography.captionStrong, color: colors.danger },
});
