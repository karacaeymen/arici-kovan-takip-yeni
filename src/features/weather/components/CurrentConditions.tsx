import { StyleSheet, View } from 'react-native';

import { ListItem } from '../../../components/ui/ListItem/ListItem';
import { t } from '../../../i18n';
import { formatDecimal } from '../../../lib/format';
import { colors, radius } from '../../../theme';

import { temperatureText } from './weatherTexts';

// Şu anki havanın ayrıntıları (TODO.md T5.2): hissedilen, nem, rüzgâr, yağış. Sağlayıcının
// vermediği değerin satırı görünmez.

export interface CurrentConditionsProps {
  apparentTemperature: number | null;
  relativeHumidity: number | null;
  windSpeed: number | null;
  windGusts: number | null;
  precipitation: number | null;
}

export function CurrentConditions(current: CurrentConditionsProps) {
  const { apparentTemperature, relativeHumidity, windSpeed, windGusts, precipitation } = current;
  if ([apparentTemperature, relativeHumidity, windSpeed, precipitation].every((v) => v === null)) {
    return null;
  }
  return (
    <View style={styles.group}>
      {apparentTemperature !== null ? (
        <ListItem
          icon="thermometer"
          title={t('weather.current.feelsLike')}
          value={temperatureText(apparentTemperature)}
        />
      ) : null}
      {relativeHumidity !== null ? (
        <ListItem
          icon="water-percent"
          title={t('weather.current.humidity')}
          value={t('weather.percent', { value: Math.round(relativeHumidity) })}
        />
      ) : null}
      {windSpeed !== null ? (
        <ListItem
          icon="weather-windy"
          title={t('weather.current.wind')}
          subtitle={
            windGusts !== null ? t('weather.gusts', { value: Math.round(windGusts) }) : undefined
          }
          value={t('weather.speed', { value: Math.round(windSpeed) })}
        />
      ) : null}
      {precipitation !== null ? (
        <ListItem
          icon="water-outline"
          title={t('weather.current.precipitation')}
          value={t('weather.millimeters', { value: formatDecimal(precipitation) })}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
});
