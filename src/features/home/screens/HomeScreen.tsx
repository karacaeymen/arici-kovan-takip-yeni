import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../../components/ui/AppText/AppText';
import { t } from '../../../i18n';
import { colors, spacing, TAB_BAR_CLEARANCE } from '../../../theme';

// İskelet ekran. Bugünün görevleri T4.7'de eklenecek.
export function HomeScreen() {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: headerHeight, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE };
  return (
    <View style={[styles.container, padding]}>
      <AppText variant="title" header align="center">
        {t('app.name')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.screen,
    backgroundColor: colors.background,
  },
});
