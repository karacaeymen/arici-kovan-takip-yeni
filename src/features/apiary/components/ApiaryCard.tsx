import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, PRESS_SCALE, radius, spacing, typography } from '../../../theme';

// Arılık listesindeki kart (TODO.md T2.2; tasarım v3 "Zeytinlik"): solda bal rengi plaka, ortada
// büyük ad ve altında konum durumu. Konum yoksa kart aynı kalır, alt satır turuncu nokta ve
// yazıyla uyarır: o arılık için hava uyarısı gelmez. Plakaya kovan sayısı T2.3/T3.x'te gelecek;
// o zamana kadar plakada kovan simgesi durur.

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
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.plate}>
        <MaterialCommunityIcons name="beehive-outline" size={26} color={colors.onHoneySoft} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{name}</Text>
        {hasLocation ? (
          <View style={styles.line}>
            <MaterialCommunityIcons name="map-marker-outline" size={18} color={colors.textMuted} />
            <Text style={styles.muted}>{tag}</Text>
          </View>
        ) : (
          <View style={styles.line}>
            <View style={styles.dot} />
            <Text style={styles.warning}>{tag}</Text>
          </View>
        )}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
    </Pressable>
  );
});

const PLATE_SIZE = 48;
const DOT_SIZE = 8;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceAlt, transform: [{ scale: PRESS_SCALE }] },
  plate: {
    width: PLATE_SIZE,
    height: PLATE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.plate,
    backgroundColor: colors.honeySoft,
  },
  body: { flex: 1, gap: 2 },
  title: { ...typography.subtitle, color: colors.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  muted: { ...typography.caption, flex: 1, color: colors.textMuted },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: colors.warning,
  },
  warning: { ...typography.captionStrong, flex: 1, color: colors.warning },
});
