import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/ui/Card/Card';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Özet panelinin hava kartı yeri (TODO.md T3.7). T5.2'deki `WeatherWidget` kendi hook'uyla
// `children` olarak buraya konur; o gelene kadar "yakında" kartı görünür.

export function WeatherCardSlot({ children }: { children?: ReactNode }) {
  if (children) return <>{children}</>;
  return (
    <Card>
      <View accessible style={styles.row}>
        <MaterialCommunityIcons name="weather-partly-cloudy" size={32} color={colors.secondary} />
        <View style={styles.texts}>
          <Text accessibilityRole="header" style={styles.title}>
            {t('apiary.dashboard.weatherTitle')}
          </Text>
          <Text style={styles.message}>{t('apiary.dashboard.weatherSoon')}</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  texts: { flex: 1, gap: spacing.xs },
  title: { ...typography.subtitle, color: colors.text },
  message: { ...typography.body, color: colors.textMuted },
});
