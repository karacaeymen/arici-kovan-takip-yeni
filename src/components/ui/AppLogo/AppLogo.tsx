import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, typography } from '../../../theme';
import { Hexagon } from '../Hexagon/Hexagon';
import { Bob } from '../Motion/Bob';
import { HoneyDrip } from './HoneyDrip';

// Uygulama logosu ve adı (tasarım v5 "Petek ve cam"): bal geçişli altıgen içinde kovan simgesi,
// altından süzülen bal damlası, altında ad. Altıgen hafifçe süzülür. Giriş ekranlarının üstünde
// durur; ekran okuyucuya yalnızca ad okunur.

export function AppLogo() {
  return (
    <View style={styles.container}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Bob>
          <Hexagon size={96} fill="honey">
            <MaterialCommunityIcons name="beehive-outline" size={52} color={colors.onHoneySoft} />
          </Hexagon>
        </Bob>
        <View style={styles.drip}>
          <HoneyDrip />
        </View>
      </View>
      <Text style={styles.name}>{t('app.name')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 6 },
  drip: { alignItems: 'center', marginTop: -6 },
  name: { ...typography.title, fontSize: 28, lineHeight: 34, color: colors.text },
});
