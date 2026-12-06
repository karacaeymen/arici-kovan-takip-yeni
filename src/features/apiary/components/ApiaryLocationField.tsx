import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { formatDecimal } from '../../../lib/format';
import { colors, radius, spacing, typography } from '../../../theme';

import { LocationConsentModal } from './LocationConsentModal';
import { ManualLocationInput } from './ManualLocationInput';

// Arılık formunun konum kısmı (TODO.md T2.1–T2.2): durum satırı, "Konumu al" / "Elle gir"
// düğmeleri, elle giriş alanları ve açık rıza paneli. Durum ve eylemler props ile gelir.

export type LocationFieldValue =
  | { kind: 'none' }
  | { kind: 'gps'; latitude: number; longitude: number }
  | { kind: 'manual'; latitude: string; longitude: string };

export type LocationFailureKind =
  'permission_denied' | 'services_disabled' | 'timeout' | 'unavailable';
export type CoordinateErrorKind = 'required' | 'invalid' | 'out_of_range';

export interface ApiaryLocationFieldProps {
  value: LocationFieldValue;
  locating: boolean;
  failure: LocationFailureKind | null;
  canAskAgain: boolean;
  consentVisible: boolean;
  latitudeError?: CoordinateErrorKind;
  longitudeError?: CoordinateErrorKind;
  request: () => void;
  allow: () => void;
  chooseManual: () => void;
  closeConsent: () => void;
  openSettings: () => void;
  setLatitude: (text: string) => void;
  setLongitude: (text: string) => void;
  clear: () => void;
}

const errorText = (kind: CoordinateErrorKind | undefined, field: 'latitude' | 'longitude') => {
  if (!kind) return null;
  return kind === 'out_of_range'
    ? t(`location.errors.out_of_range_${field}`)
    : t(`location.errors.${kind}`);
};

export function ApiaryLocationField(props: ApiaryLocationFieldProps) {
  const { value, locating, failure } = props;
  const status =
    value.kind === 'gps'
      ? t('apiary.location.coordinates', {
          latitude: formatDecimal(value.latitude),
          longitude: formatDecimal(value.longitude),
        })
      : value.kind === 'none'
        ? t('apiary.location.none')
        : null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('apiary.form.location')}</Text>
      {status ? (
        <View style={[styles.status, value.kind === 'none' && styles.statusWarning]}>
          <MaterialCommunityIcons
            name={value.kind === 'gps' ? 'map-marker-check-outline' : 'map-marker-off-outline'}
            size={24}
            color={value.kind === 'gps' ? colors.success : colors.warning}
          />
          <View style={styles.statusText}>
            {value.kind === 'gps' ? (
              <Text style={styles.caption}>{t('apiary.location.gps')}</Text>
            ) : null}
            <Text style={styles.statusTitle}>{status}</Text>
          </View>
        </View>
      ) : (
        <ManualLocationInput
          latitude={value.kind === 'manual' ? value.latitude : ''}
          longitude={value.kind === 'manual' ? value.longitude : ''}
          onChangeLatitude={props.setLatitude}
          onChangeLongitude={props.setLongitude}
          latitudeError={errorText(props.latitudeError, 'latitude')}
          longitudeError={errorText(props.longitudeError, 'longitude')}
        />
      )}
      {failure ? (
        <Text accessibilityRole="alert" style={styles.failure}>
          {t(`location.failures.${failure}`)}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Button
          variant="secondary"
          icon="crosshairs-gps"
          label={
            value.kind === 'gps'
              ? t('apiary.location.retake')
              : value.kind === 'manual'
                ? t('apiary.location.fromPhone')
                : t('apiary.location.add')
          }
          onPress={props.request}
          loading={locating}
        />
        {value.kind === 'none' ? (
          <Button variant="text" label={t('apiary.location.manual')} onPress={props.chooseManual} />
        ) : (
          <Button
            variant="text"
            destructive
            label={t('apiary.location.clear')}
            onPress={props.clear}
          />
        )}
      </View>
      <LocationConsentModal
        visible={props.consentVisible}
        canAskAgain={props.canAskAgain}
        onAllow={props.allow}
        onOpenSettings={props.openSettings}
        onManual={props.chooseManual}
        onClose={props.closeConsent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { ...typography.captionStrong, color: colors.text },
  status: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.successBackground,
  },
  statusWarning: { backgroundColor: colors.warningBackground },
  statusText: { flex: 1 },
  caption: { ...typography.label, color: colors.textMuted },
  statusTitle: { ...typography.bodyStrong, color: colors.text },
  failure: { ...typography.captionStrong, color: colors.danger },
  actions: { gap: spacing.xs },
});
