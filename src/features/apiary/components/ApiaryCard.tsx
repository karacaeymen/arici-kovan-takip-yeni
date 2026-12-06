import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, MIN_TOUCH_SIZE, radius, spacing, typography } from '../../../theme';

// Arılık listesindeki satır (TODO.md T2.2; docs/tasarim "Arılıklar"): büyük ad ve konum
// durumu (ikon + yazı). Konum yoksa uyarı renginde: o arılık için hava uyarısı gelmez.
// Kovan sayısı ve son ziyaret T2.3 ve T3.x'te eklenecek.

export interface ApiaryCardProps {
  name: string;
  hasLocation: boolean;
  onPress: () => void;
}

export const ApiaryCard = memo(function ApiaryCard({
  name,
  hasLocation,
  onPress,
}: ApiaryCardProps) {
  const tag = hasLocation ? t('apiary.card.locationSaved') : t('apiary.card.noLocation');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${tag}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.main}>
        <Text style={styles.title}>{name}</Text>
        <View style={[styles.tag, hasLocation ? styles.tagMuted : styles.tagWarning]}>
          <MaterialCommunityIcons
            name={hasLocation ? 'map-marker-outline' : 'map-marker-off-outline'}
            size={18}
            color={hasLocation ? colors.textMuted : colors.warning}
          />
          <Text style={[styles.tagText, !hasLocation && styles.tagTextWarning]}>{tag}</Text>
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={28} color={colors.textMuted} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TOUCH_SIZE + spacing.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  main: { flex: 1, gap: spacing.xs, alignItems: 'flex-start' },
  title: { ...typography.subtitle, color: colors.text },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  tagMuted: { backgroundColor: colors.surfaceAlt },
  tagWarning: { backgroundColor: colors.warningBackground },
  tagText: { ...typography.label, color: colors.textMuted },
  tagTextWarning: { color: colors.warning },
});
