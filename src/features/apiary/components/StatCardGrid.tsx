import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import type { IconName } from '../../../components/ui/Button/Button';
import { Card } from '../../../components/ui/Card/Card';
import { t } from '../../../i18n';
import { formatDecimal } from '../../../lib/format';
import { colors, radius, spacing, typography } from '../../../theme';

// Özet paneli sayı kartı (TODO.md T3.7): aktif kovan, denetim, arınma, bu sezonun balı ve
// ortalama varroa. Değerler `useApiaryStats`'tan gelir; dikkat isteyen sayı turuncu yazılır
// (renk tek başına anlam taşımaz: etiket aynı şeyi söyler).

export interface StatCardValues {
  totalHives: number;
  activeHives: number;
  inspectedRecently: number;
  notInspectedRecently: number;
  inWithdrawal: number;
  seasonHoneyKg: number;
  averageVarroaPercent: number | null;
}

interface Tile {
  key: string;
  icon: IconName;
  label: string;
  value: string;
  attention?: boolean;
}

function tilesOf(stats: StatCardValues): Tile[] {
  const varroa = stats.averageVarroaPercent;
  return [
    {
      key: 'active',
      icon: 'beehive-outline',
      label: t('apiary.dashboard.activeHives'),
      value: t('apiary.dashboard.activeOfTotal', {
        active: stats.activeHives,
        total: stats.totalHives,
      }),
    },
    {
      key: 'inspected',
      icon: 'clipboard-check-outline',
      label: t('apiary.dashboard.inspectedRecently'),
      value: String(stats.inspectedRecently),
    },
    {
      key: 'notInspected',
      icon: 'clipboard-clock-outline',
      label: t('apiary.dashboard.notInspectedRecently'),
      value: String(stats.notInspectedRecently),
      attention: stats.notInspectedRecently > 0,
    },
    {
      key: 'withdrawal',
      icon: 'timer-sand',
      label: t('apiary.dashboard.inWithdrawal'),
      value: String(stats.inWithdrawal),
      attention: stats.inWithdrawal > 0,
    },
    {
      key: 'honey',
      icon: 'beaker-outline',
      label: t('apiary.dashboard.seasonHoney'),
      value: t('apiary.dashboard.honeyKg', { value: formatDecimal(stats.seasonHoneyKg) }),
    },
    {
      key: 'varroa',
      icon: 'bug-outline',
      label: t('apiary.dashboard.averageVarroa'),
      value:
        varroa === null
          ? t('apiary.dashboard.noMeasurement')
          : t('apiary.dashboard.varroaPercent', { value: formatDecimal(varroa) }),
    },
  ];
}

export function StatCardGrid({ stats }: { stats: StatCardValues }) {
  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>
        {t('apiary.dashboard.statsTitle')}
      </Text>
      <View style={styles.grid}>
        {tilesOf(stats).map((tile) => (
          <View
            key={tile.key}
            accessible
            accessibilityLabel={`${tile.label}: ${tile.value}`}
            style={styles.tile}
          >
            <MaterialCommunityIcons
              name={tile.icon}
              size={24}
              color={tile.attention ? colors.warning : colors.secondary}
            />
            <Text style={[styles.value, tile.attention && styles.attention]}>{tile.value}</Text>
            <Text style={styles.label}>{tile.label}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  value: { ...typography.number, color: colors.text },
  attention: { color: colors.warning },
  label: { ...typography.caption, color: colors.textMuted },
});
