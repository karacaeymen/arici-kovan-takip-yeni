import { StyleSheet, View } from 'react-native';

import { ListItem } from '../../../components/ui/ListItem/ListItem';
import { t } from '../../../i18n';
import { formatDecimal } from '../../../lib/format';
import { colors, radius } from '../../../theme';

// Arılık detayındaki bilgi grubu (TODO.md T2.2): konum, iklim bölgesi ve notlar.

export interface ApiaryInfoProps {
  latitude: number | null;
  longitude: number | null;
  /** Görünen iklim bölgesi adı; seçilmediyse `null`. */
  climateLabel: string | null;
  notes: string | null;
}

export function ApiaryInfo({ latitude, longitude, climateLabel, notes }: ApiaryInfoProps) {
  const hasLocation = latitude !== null && longitude !== null;
  return (
    <View style={styles.group}>
      <ListItem
        icon={hasLocation ? 'map-marker-outline' : 'map-marker-off-outline'}
        title={t('apiary.detail.location')}
        subtitle={
          hasLocation
            ? t('apiary.location.coordinates', {
                latitude: formatDecimal(latitude),
                longitude: formatDecimal(longitude),
              })
            : t('apiary.location.none')
        }
      />
      <ListItem
        icon="weather-partly-snowy-rainy"
        title={t('apiary.detail.climateProfile')}
        subtitle={climateLabel ?? t('apiary.climate.placeholder')}
      />
      {notes ? (
        <ListItem icon="note-text-outline" title={t('apiary.detail.notes')} subtitle={notes} />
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
