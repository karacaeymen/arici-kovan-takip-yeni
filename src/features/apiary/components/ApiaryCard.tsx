import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Hexagon } from '../../../components/ui/Hexagon/Hexagon';
import { Bob } from '../../../components/ui/Motion/Bob';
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

// Arılık listesindeki kart (TODO.md T2.2; tasarım v5 "Petek ve cam"): buzlu cam kart, solda açık
// bal altıgeni içinde hafifçe süzülen kovan simgesi, ortada büyük ad ve altında konum durumu.
// Konum yoksa kartın kenarı turuncu olur ve alt satır uyarı ikonu ve yazıyla uyarır: o arılık için
// hava uyarısı gelmez. Plakaya kovan sayısı T2.3/T3.x'te gelecek.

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
      style={({ pressed }) => [styles.card, !hasLocation && styles.warn, pressed && styles.pressed]}
    >
      <Hexagon
        size={PLATE_W}
        height={PLATE_H}
        fill={hasLocation ? colors.honeyTint : colors.primarySoft}
      >
        <Bob>
          <MaterialCommunityIcons name="beehive-outline" size={30} color={colors.onHoneySoft} />
        </Bob>
      </Hexagon>
      <View style={styles.body}>
        <Text style={styles.title}>{name}</Text>
        {hasLocation ? (
          <View style={styles.line}>
            <MaterialCommunityIcons name="map-marker-outline" size={20} color={colors.success} />
            <Text style={styles.saved}>{tag}</Text>
          </View>
        ) : (
          <View style={styles.line}>
            <MaterialCommunityIcons name="alert-outline" size={20} color={colors.warning} />
            <Text style={styles.warning}>{tag}</Text>
          </View>
        )}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
    </Pressable>
  );
});

const PLATE_W = 52;
const PLATE_H = 60;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: spacing.lg,
    paddingHorizontal: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassCard,
    ...shadows.card,
  },
  warn: { borderWidth: CONTROL_BORDER, borderColor: colors.warning },
  pressed: { backgroundColor: colors.glassButtonPressed, transform: [{ scale: PRESS_SCALE }] },
  body: { flex: 1, gap: 2 },
  title: { ...typography.subtitle, color: colors.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  saved: { ...typography.captionStrong, flex: 1, color: colors.success },
  warning: { ...typography.captionStrong, flex: 1, color: colors.warning },
});
