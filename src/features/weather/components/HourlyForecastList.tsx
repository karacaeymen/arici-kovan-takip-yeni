import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { IconName } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

import { type ConditionName, temperatureText } from './weatherTexts';

// Saatlik tahmin (TODO.md T5.2): yana kayan saat kutuları. Her kutu ekran okuyucuya tek öğe okunur.

export interface HourlyForecastItem {
  time: string;
  clock: string;
  temperature: number | null;
  precipitationProbability: number | null;
  condition: ConditionName;
  icon: IconName;
}

export function HourlyForecastList({ hours }: { hours: readonly HourlyForecastItem[] }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {hours.map((hour) => {
        const temperature = temperatureText(hour.temperature);
        const chance = hour.precipitationProbability;
        const label = [
          hour.clock,
          t(`weather.condition.${hour.condition}`),
          temperature,
          chance === null ? null : t('weather.rainChance', { value: Math.round(chance) }),
        ];
        return (
          <View
            key={hour.time}
            accessible
            accessibilityLabel={label.filter(Boolean).join(', ')}
            style={styles.hour}
          >
            <Text style={styles.muted}>{hour.clock}</Text>
            <MaterialCommunityIcons name={hour.icon} size={28} color={colors.secondary} />
            <Text style={styles.temperature}>{temperature}</Text>
            <View style={styles.chance}>
              <MaterialCommunityIcons name="water-outline" size={16} color={colors.textMuted} />
              <Text style={styles.muted}>
                {chance === null
                  ? t('weather.unknownValue')
                  : t('weather.percent', { value: Math.round(chance) })}
              </Text>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm },
  hour: {
    minWidth: 76,
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  muted: { ...typography.caption, color: colors.textMuted },
  temperature: { ...typography.number, color: colors.text },
  chance: { flexDirection: 'row', alignItems: 'center' },
});
