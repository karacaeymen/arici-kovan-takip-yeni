import { useRouter } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';
import { CurrentConditions } from '../components/CurrentConditions';
import { DailyForecastRow } from '../components/DailyForecastRow';
import { HourlyForecastList } from '../components/HourlyForecastList';
import { WeatherNotice } from '../components/WeatherNotice';
import { WeatherWidget } from '../components/WeatherWidget';
import { useWeather } from '../hooks/useWeather';

export const weatherDetailTitle = () => t('weather.title');

/** Open-Meteo lisansı (CC BY 4.0) verinin yanında kaynak bağlantısı ister. */
const SOURCE_URL = 'https://open-meteo.com/';

/** Hava detayı (TODO.md T5.2): şu an, önümüzdeki 24 saat, günlük tahmin ve kaynak. */
export function WeatherDetailScreen({ apiaryId }: { apiaryId: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { view, status, stale, refreshing, refresh } = useWeather(apiaryId);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
    >
      {view ? (
        <>
          <WeatherWidget
            current={view.current}
            today={view.today}
            updatedAt={view.updatedAt}
            stale={stale}
          />
          <Button
            variant="secondary"
            icon="refresh"
            label={t('weather.refresh')}
            loading={refreshing}
            onPress={() => void refresh()}
          />
          {view.current ? <CurrentConditions {...view.current} /> : null}
          {view.hours.length > 0 ? (
            <>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {t('weather.hourlyTitle')}
              </Text>
              <HourlyForecastList hours={view.hours} />
            </>
          ) : null}
          {view.days.length > 0 ? (
            <>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {t('weather.dailyTitle')}
              </Text>
              <View style={styles.group}>
                {view.days.map((day) => (
                  <DailyForecastRow key={day.date} {...day} />
                ))}
              </View>
            </>
          ) : null}
        </>
      ) : (
        <WeatherNotice
          status={status}
          refreshing={refreshing}
          onRetry={() => void refresh()}
          onAddLocation={() =>
            router.push({ pathname: '/apiaries/[id]/edit', params: { id: apiaryId } })
          }
        />
      )}
      <Button
        variant="text"
        icon="open-in-new"
        label={t('weather.attribution')}
        onPress={() => void Linking.openURL(SOURCE_URL).catch(() => {})}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: spacing.screen, gap: spacing.lg },
  sectionTitle: { ...typography.heading, color: colors.text, marginTop: spacing.sm },
  group: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
});
