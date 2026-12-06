import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, MIN_TOUCH_SIZE, radius, spacing, typography } from '../../../theme';

// Kovan listesindeki satır (TODO.md T2.4): büyük numara, ad, arılık ve durum. `memo`'ludur:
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
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
    >
      {selecting ? (
        <MaterialCommunityIcons
          name={selected ? 'checkbox-marked' : 'checkbox-blank-outline'}
          size={28}
          color={selected ? colors.secondary : colors.borderStrong}
        />
      ) : null}
      <Text style={styles.number}>{number}</Text>
      <View style={styles.main}>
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
      </View>
      {status === 'active' ? null : (
        <View style={styles.tag}>
          <Text style={styles.tagText}>{statusLabel}</Text>
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TOUCH_SIZE + spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primarySoft },
  pressed: { backgroundColor: colors.surfaceAlt },
  number: { ...typography.number, color: colors.text, minWidth: 96 },
  main: { flex: 1, gap: 2 },
  name: { ...typography.bodyStrong, color: colors.text },
  apiary: { ...typography.caption, color: colors.textMuted },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
  },
  tagText: { ...typography.label, color: colors.textMuted },
});
