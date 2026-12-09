import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, CONTROL_BORDER, radius, shadows, spacing, typography } from '../../../theme';

// Kovan listesindeki kart (TODO.md T2.4; tasarım v2): açık bal "plaka" içinde büyük numara, durum
// etiketi (her durumda yazılı), ad ve arılık. `memo`'ludur:
// 200 kovanlık listede yalnızca değişen satır yeniden çizilir. Bu yüzden eylemler kovan
// kimliğiyle çağrılır ve ekran aynı fonksiyonu tüm satırlara verir.

export type HiveCardStatus = 'active' | 'dead' | 'sold' | 'merged';

export interface HiveCardProps {
  id: string;
  number: number;
  name: string | null;
  status: HiveCardStatus;
  /** Liste tek arılığa ait değilse kovanın arılığı. */
  apiaryName: string | null;
  selecting: boolean;
  selected: boolean;
  /** Seçim modunda seçer/bırakır. */
  onToggle: (id: string) => void;
  /** Seçim modu dışında kovanı açar (şimdilik kraliçe ekranı; kovan detayı T3.6). */
  onOpen: (id: string) => void;
  /** Basılı tutunca seçim modunu bu kovanla açar. */
  onLongPress: (id: string) => void;
}

export const HiveCard = memo(function HiveCard(props: HiveCardProps) {
  const { id, status, selecting, selected } = props;
  const number = t('hive.card.number', { number: props.number });
  const statusLabel = t(`hive.status.${status}`);
  const details = [props.name, props.apiaryName, status === 'active' ? null : statusLabel];
  const label = [number, ...details].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityState={selecting ? { checked: selected } : undefined}
      accessibilityLabel={label}
      accessibilityHint={selecting ? undefined : t('hive.list.openHint')}
      onPress={() => (selecting ? props.onToggle(id) : props.onOpen(id))}
      onLongPress={() => props.onLongPress(id)}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        {selecting ? (
          <MaterialCommunityIcons
            name={selected ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={28}
            color={selected ? colors.secondary : colors.borderStrong}
          />
        ) : null}
        <View style={styles.plate}>
          <Text style={styles.number}>{number}</Text>
        </View>
        <View style={styles.spacer} />
        <View style={[styles.tag, TAG[status]]}>
          <Text style={[styles.tagText, TAG_TEXT[status]]}>{statusLabel}</Text>
        </View>
        {selecting ? null : (
          <MaterialCommunityIcons name="chevron-right" size={26} color={colors.textMuted} />
        )}
      </View>
      {props.name ? (
        <Text style={styles.name} numberOfLines={1}>
          {props.name}
        </Text>
      ) : null}
      {props.apiaryName ? (
        <Text style={styles.apiary} numberOfLines={1}>
          {props.apiaryName}
        </Text>
      ) : null}
    </Pressable>
  );
});

/** Durum etiketi: aktif yeşil, öldü kırmızı tonlu, diğerleri nötr (renk + yazı birlikte). */
const TAG = {
  active: { backgroundColor: colors.success },
  dead: { backgroundColor: colors.dangerBackground },
  sold: { backgroundColor: colors.surfaceAlt },
  merged: { backgroundColor: colors.surfaceAlt },
} as const;
const TAG_TEXT = {
  active: { color: colors.onSecondary },
  dead: { color: colors.dangerPressed },
  sold: { color: colors.textMuted },
  merged: { color: colors.textMuted },
} as const;

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  selected: {
    borderWidth: CONTROL_BORDER,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  spacer: { flex: 1 },
  plate: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.plate,
    backgroundColor: colors.honeySoft,
  },
  // Tek numara hizalanmaz; tabular-nums Schibsted'de noktayı genişletip "No . 1" yapıyordu.
  number: { ...typography.number, fontVariant: [], color: colors.onHoneySoft },
  name: { ...typography.subtitle, color: colors.text },
  apiary: { ...typography.body, color: colors.textMuted },
  tag: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.full },
  tagText: { ...typography.label },
});
