import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import type { IconName } from '../../../components/ui/Button/Button';
import { Card } from '../../../components/ui/Card/Card';
import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import { colors, spacing, typography } from '../../../theme';

import { type ConditionName, rangeText, temperatureText } from './weatherTexts';

// Hava kartı (TODO.md T5.2): şu anki hava, günün en yüksek/en düşük sıcaklığı ve güncellenme
// zamanı. Özet panelde `onPress` ile basılabilir karttır; detay ekranının üstünde düz durur.

export interface WeatherWidgetProps {
  current: { temperature: number | null; condition: ConditionName; icon: IconName } | null;
  today: {
    temperatureMax: number | null;
    temperatureMin: number | null;
    condition: ConditionName;
    icon: IconName;
  } | null;
  updatedAt: { date: string; clock: string };
  /** Yeni tahmin alınamadı, son tahmin görünüyor. */
  stale: boolean;
  onPress?: () => void;
}

export function WeatherWidget({ current, today, updatedAt, stale, onPress }: WeatherWidgetProps) {
  const main = current ?? today;
  const temperature = current ? temperatureText(current.temperature) : null;
  const condition = t(`weather.condition.${main?.condition ?? 'unknown'}`);
  const range = today ? rangeText(today) : null;
  const staleText = stale ? t('weather.stale') : null;
  const updated = t('weather.updatedAt', {
    date: formatCalendarDate(updatedAt.date),
    time: updatedAt.clock,
  });
  const label = [t('weather.title'), temperature, condition, range, staleText, updated]
    .filter(Boolean)
    .join(', ');

  return (
    <Card onPress={onPress} accessibilityLabel={`${label}. ${t('weather.openDetail')}`}>
      {onPress ? (
        <View style={styles.row}>
          <Text style={[styles.title, styles.grow]}>{t('weather.title')}</Text>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
        </View>
      ) : null}
      <View style={styles.row}>
        <MaterialCommunityIcons
          name={main?.icon ?? 'cloud-question-outline'}
          size={48}
          color={colors.secondary}
        />
        {temperature ? <Text style={styles.temperature}>{temperature}</Text> : null}
        <View style={styles.grow}>
          <Text style={styles.condition}>{condition}</Text>
          {range ? <Text style={styles.muted}>{range}</Text> : null}
        </View>
      </View>
      {staleText ? (
        <View style={styles.row}>
          <MaterialCommunityIcons name="cloud-off-outline" size={24} color={colors.warning} />
          <Text style={[styles.stale, styles.grow]}>{staleText}</Text>
        </View>
      ) : null}
      <Text style={styles.muted}>{updated}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  grow: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  temperature: { ...typography.title, fontVariant: ['tabular-nums'], color: colors.text },
  condition: { ...typography.bodyStrong, color: colors.text },
  muted: { ...typography.caption, color: colors.textMuted },
  stale: { ...typography.captionStrong, color: colors.warning },
});
