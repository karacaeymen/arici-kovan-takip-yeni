import { Platform, StyleSheet, Text, View } from 'react-native';

import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Elle konum girişi (TODO.md T2.1): konum izni verilmezse ya da telefon konumu bulamazsa.
// Değerler metin olarak tutulur; doğrulamayı servis yapar (`parseManualCoordinates`).

export interface ManualLocationInputProps {
  latitude: string;
  longitude: string;
  onChangeLatitude: (text: string) => void;
  onChangeLongitude: (text: string) => void;
  latitudeError?: string | null;
  longitudeError?: string | null;
  editable?: boolean;
}

// iOS'un sayı klavyesinde eksi işareti yok; noktalama klavyesi ikisini de verir.
const KEYBOARD = Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'decimal-pad';

export function ManualLocationInput({
  latitude,
  longitude,
  onChangeLatitude,
  onChangeLongitude,
  latitudeError,
  longitudeError,
  editable = true,
}: ManualLocationInputProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.help}>{t('location.manual.help')}</Text>
      <TextField
        label={t('location.manual.latitude')}
        value={latitude}
        onChangeText={onChangeLatitude}
        hint={t('location.manual.latitudeHint')}
        error={latitudeError}
        keyboardType={KEYBOARD}
        autoCapitalize="none"
        maxLength={20}
        editable={editable}
      />
      <TextField
        label={t('location.manual.longitude')}
        value={longitude}
        onChangeText={onChangeLongitude}
        hint={t('location.manual.longitudeHint')}
        error={longitudeError}
        keyboardType={KEYBOARD}
        autoCapitalize="none"
        maxLength={20}
        editable={editable}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  help: { ...typography.caption, color: colors.textMuted },
});
