import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppLogo } from '../../../components/ui/AppLogo/AppLogo';
import { FlyingBee } from '../../../components/ui/Bee/FlyingBee';
import { Enter } from '../../../components/ui/Motion/Enter';
import { spacing, TAB_BAR_CLEARANCE } from '../../../theme';

// İskelet ekran (tasarım v5 "Petek ve cam"): petek zeminde altıgen logo ve üstünden geçen arı.
// Bugünün görevleri T4.7'de, hava kartı hava özelliğiyle eklenecek.
export function HomeScreen() {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: headerHeight, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE };
  return (
    <View style={[styles.container, padding]}>
      <FlyingBee size={34} style={{ top: headerHeight + spacing.lg }} />
      <Enter>
        <AppLogo />
      </Enter>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.screen,
  },
});
