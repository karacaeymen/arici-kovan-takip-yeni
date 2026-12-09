import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import {
  colors,
  CONTROL_BORDER,
  PRESS_SCALE,
  radius,
  shadows,
  spacing,
  typography,
} from '../../../theme';

// Arılık listesindeki kart (TODO.md T2.2; tasarım v2 "Arılıklar"): büyük ad ve konum durumu
// (ikon + yazı). Konum yoksa kart turuncu kenarlı ve uyarı şeritli: o arılık için hava uyarısı
// gelmez. Uyarılı kartın kenarı kalın olduğu için iç boşluğu o kadar azaltılır; böylece iki
// kartın yazıları aynı hizada kalır. Kovan sayısı ve son ziyaret T2.3 ve T3.x'te eklenecek.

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
      style={({ pressed }) => [
        styles.card,
        !hasLocation && styles.cardWarning,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.top}>
        <Text style={styles.title}>{name}</Text>
        <MaterialCommunityIcons name="chevron-right" size={26} color={colors.textMuted} />
      </View>
      {hasLocation ? (
        <View style={styles.line}>
          <MaterialCommunityIcons name="map-marker-outline" size={20} color={colors.success} />
          <Text style={styles.ok}>{tag}</Text>
        </View>
      ) : (
        <View style={styles.warning}>
          <MaterialCommunityIcons name="alert-outline" size={20} color={colors.warning} />
          <Text style={styles.warningText}>{tag}</Text>
        </View>
      )}
    </Pressable>
  );
});

const CARD_BORDER = 1;

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderRadius: radius.lg,
    borderWidth: CARD_BORDER,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  cardWarning: {
    borderWidth: CONTROL_BORDER,
    borderColor: colors.warning,
    padding: spacing.screen - (CONTROL_BORDER - CARD_BORDER),
  },
  pressed: { backgroundColor: colors.surfaceAlt, transform: [{ scale: PRESS_SCALE }] },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { ...typography.subtitle, flex: 1, color: colors.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  ok: { ...typography.bodyStrong, color: colors.success },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    // Kartın köşesiyle uyumlu (iç köşe = dış köşe − iç boşluk; 24 − 20 ≈ küçük köşe).
    borderRadius: radius.sm,
    backgroundColor: colors.warningBackground,
  },
  warningText: { ...typography.bodyStrong, flex: 1, color: colors.onPrimarySoft },
});
