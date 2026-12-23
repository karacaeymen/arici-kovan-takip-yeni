import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import type { IconName } from '../../../components/ui/Button/Button';
import { Card } from '../../../components/ui/Card/Card';
import { ListItem } from '../../../components/ui/ListItem/ListItem';
import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import { colors, radius, spacing, typography } from '../../../theme';

// Özet paneli uyarı kartı (TODO.md T3.7): dikkat isteyen kovanlar, numaralarıyla. Uyarılar
// `useApiaryAlerts`'tan önem sırasıyla gelir; yoksa "Her şey yolunda".

export type AlertKind = 'queenless' | 'queenNotSeen' | 'highVarroa' | 'notInspected' | 'withdrawal';

export interface AlertItem {
  kind: AlertKind;
  hives: { number: number; safeOn?: string }[];
}

const ICONS: Record<AlertKind, IconName> = {
  queenless: 'crown-outline',
  highVarroa: 'bug-outline',
  queenNotSeen: 'eye-off-outline',
  notInspected: 'clipboard-clock-outline',
  withdrawal: 'timer-sand',
};

const URGENT: ReadonlySet<AlertKind> = new Set(['queenless', 'highVarroa']);

function detailOf({ kind, hives }: AlertItem): string {
  if (kind === 'withdrawal') {
    return hives
      .map((hive) =>
        hive.safeOn
          ? t('apiary.dashboard.hiveSafeOn', {
              number: hive.number,
              date: formatCalendarDate(hive.safeOn),
            })
          : t('apiary.dashboard.hiveNumbers', { numbers: hive.number }),
      )
      .join('\n');
  }
  return t('apiary.dashboard.hiveNumbers', {
    numbers: hives.map((hive) => hive.number).join(', '),
  });
}

export function AlertSection({ alerts }: { alerts: AlertItem[] }) {
  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>
        {t('apiary.dashboard.alertsTitle')}
      </Text>
      {alerts.length === 0 ? (
        <View accessible style={styles.allGood}>
          <MaterialCommunityIcons name="check-circle-outline" size={28} color={colors.success} />
          <View style={styles.texts}>
            <Text style={styles.allGoodTitle}>{t('apiary.dashboard.allGoodTitle')}</Text>
            <Text style={styles.allGoodMessage}>{t('apiary.dashboard.allGoodMessage')}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.list}>
          {alerts.map((alert) => (
            <ListItem
              key={alert.kind}
              icon={ICONS[alert.kind]}
              title={t(`apiary.dashboard.alerts.${alert.kind}`)}
              subtitle={detailOf(alert)}
              destructive={URGENT.has(alert.kind)}
            />
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.text },
  allGood: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.successBackground,
  },
  texts: { flex: 1, gap: spacing.xs },
  allGoodTitle: { ...typography.bodyStrong, color: colors.success },
  allGoodMessage: { ...typography.caption, color: colors.text },
  list: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
});
