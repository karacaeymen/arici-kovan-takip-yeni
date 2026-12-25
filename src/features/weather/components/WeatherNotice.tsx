import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button, type IconName } from '../../../components/ui/Button/Button';
import { Card } from '../../../components/ui/Card/Card';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Gösterilecek tahmin yokken hava kartının yerine geçen kart (TODO.md T5.2): yükleniyor, veri yok,
// arılığın konumu yok ya da arılık sunucuda yok.

export interface WeatherNoticeProps {
  status: 'loading' | 'unavailable' | 'location_missing' | 'apiary_not_found';
  refreshing: boolean;
  onRetry: () => void;
  onAddLocation: () => void;
}

const ICONS: Record<Exclude<WeatherNoticeProps['status'], 'loading'>, IconName> = {
  unavailable: 'cloud-off-outline',
  location_missing: 'map-marker-off-outline',
  apiary_not_found: 'map-marker-question-outline',
};

export function WeatherNotice({ status, refreshing, onRetry, onAddLocation }: WeatherNoticeProps) {
  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>
        {t('weather.title')}
      </Text>
      <View style={styles.row}>
        {status === 'loading' ? (
          <ActivityIndicator color={colors.secondary} />
        ) : (
          <MaterialCommunityIcons name={ICONS[status]} size={32} color={colors.secondary} />
        )}
        <Text style={styles.message}>{t(`weather.status.${status}`)}</Text>
      </View>
      {status === 'location_missing' ? (
        <Button
          icon="map-marker-plus-outline"
          label={t('weather.addLocation')}
          onPress={onAddLocation}
        />
      ) : null}
      {status !== 'loading' ? (
        <Button
          variant="secondary"
          icon="refresh"
          label={t('common.retry')}
          loading={refreshing}
          onPress={onRetry}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.subtitle, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  message: { ...typography.body, flex: 1, color: colors.textMuted },
});
