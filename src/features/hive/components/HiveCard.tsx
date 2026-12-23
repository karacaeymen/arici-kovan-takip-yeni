import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Hexagon } from '../../../components/ui/Hexagon/Hexagon';
import { Enter } from '../../../components/ui/Motion/Enter';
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

// Kovan listesindeki kart (TODO.md T2.4; tasarım v5 "Petek ve cam"): buzlu cam kart; solda altıgen
// plaka içinde "No." ve büyük numara (aktif kovanda bal geçişli, diğerlerinde soluk), yanında ad,
// durum etiketi (her durumda yazılı) ve arılık. Kart açılırken aşağıdan kayarak belirir. `memo`'ludur:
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
    <Enter>
      <Pressable
        accessibilityRole={selecting ? 'checkbox' : 'button'}
        accessibilityState={selecting ? { checked: selected } : undefined}
        accessibilityLabel={label}
        accessibilityHint={selecting ? undefined : t('hive.list.openHint')}
        onPress={() => (selecting ? props.onToggle(id) : props.onOpen(id))}
        onLongPress={() => props.onLongPress(id)}
        style={({ pressed }) => [
          styles.card,
          selected && styles.selected,
          pressed && styles.pressed,
        ]}
      >
        {selecting ? (
          <MaterialCommunityIcons
            name={selected ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={28}
            color={selected ? colors.secondary : colors.borderStrong}
          />
        ) : null}
        <Hexagon size={56} height={64} fill={status === 'active' ? 'honey' : colors.emptyCell}>
          <Text style={styles.plateLabel}>{t('hive.card.plateLabel')}</Text>
          <Text style={styles.number}>{props.number}</Text>
        </Hexagon>
        <View style={styles.body}>
          <View style={styles.top}>
            <Text style={[styles.name, !props.name && styles.nameMuted]} numberOfLines={1}>
              {props.name ?? number}
            </Text>
            <View style={[styles.tag, TAG[status]]}>
              <Text style={[styles.tagText, TAG_TEXT[status]]}>{statusLabel}</Text>
            </View>
          </View>
          {props.apiaryName ? (
            <Text style={styles.apiary} numberOfLines={1}>
              {props.apiaryName}
            </Text>
          ) : null}
        </View>
        {selecting ? null : (
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
        )}
      </Pressable>
    </Enter>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassCard,
    ...shadows.card,
  },
  selected: {
    borderWidth: CONTROL_BORDER,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  pressed: { backgroundColor: colors.glassButtonPressed, transform: [{ scale: PRESS_SCALE }] },
  body: { flex: 1, minWidth: 0, gap: spacing.xs },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  plateLabel: { ...typography.label, fontSize: 11, lineHeight: 12, color: colors.onHoneySoft },
  number: { ...typography.number, lineHeight: 24, color: colors.text },
  name: { ...typography.bodyStrong, fontSize: 18, flex: 1, color: colors.text },
  nameMuted: { color: colors.textMuted },
  apiary: { ...typography.body, color: colors.textMuted },
  tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full },
  tagText: { ...typography.label },
});
