import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useIsFocused, useRouter } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../../../i18n';
import type { IconName } from '../../../components/ui/Button/Button';
import { GlassSurface } from '../../../components/ui/GlassSurface/GlassSurface';
import { GlassTarget, GlassTargetProvider } from '../../../components/ui/GlassSurface/GlassTarget';
import { HoneycombBackdrop } from '../../../components/ui/HoneycombBackdrop/HoneycombBackdrop';
import { colors, spacing, typography } from '../../../theme';
import { GlassTabBar } from '../components/GlassTabBar';
import { SyncBanner } from '../components/SyncBanner';
import { useSyncStatus } from '../hooks/useSyncStatus';

// Sekmelerin ortak başlığı (TODO.md T1.9): üstte senkron şeridi (gerekiyorsa), altında sayfa
// başlığı. `(tabs)/_layout.tsx` bunu `header` olarak verir. Şeride basınca senkron ayrıntıları açılır.
// Tasarım v4 "Bal, cam": başlık yarı saydam cam yüzeydir ve içeriğin üstünde durur (`headerTransparent`);
// sekme çubuğu yüzen camdır (`GlassTabBar`). Sekme ekranları üstte başlık, altta çubuk kadar boşluk bırakır.

type Tab = 'index' | 'apiaries' | 'calendar' | 'settings';

const TABS: Record<Tab, { title: () => string; icon: IconName }> = {
  index: { title: () => t('tabs.home'), icon: 'home-variant-outline' },
  apiaries: { title: () => t('tabs.apiaries'), icon: 'beehive-outline' },
  calendar: { title: () => t('tabs.calendar'), icon: 'calendar-month-outline' },
  settings: { title: () => t('tabs.settings'), icon: 'cog-outline' },
};

/** Sekme ikonu; rengini cam sekme çubuğu verir (etkin sekme koyu, diğerleri soluk). */
function TabIcon({ name, color }: { name: IconName; color: string }) {
  return <MaterialCommunityIcons name={name} size={22} color={color} />;
}

/**
 * Sekmenin başlığı ve simgesi. Rota dosyası `i18n`'i import edemediği ve 30 satırı aşmaması
 * gerektiği için `(tabs)/_layout.tsx` sekme ayarlarını buradan alır.
 */
export function tabOptions(tab: Tab) {
  const { title, icon } = TABS[tab];
  return {
    title: title(),
    tabBarIcon: ({ focused, color }: { focused: boolean; color?: ColorValue | null }) => (
      <TabIcon
        name={icon}
        color={
          typeof color === 'string' ? color : focused ? colors.onPrimarySoft : colors.textMuted
        }
      />
    ),
  };
}

/** Yüzen cam sekme çubuğu (`<Tabs tabBar={renderTabBar}>`). */
export const renderTabBar = (props: BottomTabBarProps) => <GlassTabBar {...props} />;

/** Sekmeleri saran cam sağlayıcısı: Android'de başlık ve çubuk odaktaki ekranı bulanıklaştırır. */
export const TabsGlass = GlassTargetProvider;

function TabScene({ children }: { children: ReactNode }) {
  return (
    <GlassTarget focused={useIsFocused()}>
      <View style={styles.scene}>
        <HoneycombBackdrop />
        {children}
      </View>
    </GlassTarget>
  );
}

/** Her sekme ekranını petek desenli zemine ve bulanıklık hedefine sarar (`<Tabs screenLayout={renderTabScene}>`). */
export const renderTabScene = ({ children }: { children: ReactNode }) => (
  <TabScene>{children}</TabScene>
);

/** `<Tabs {...tabsProps}>`: cam başlık, ekran sarmalayıcısı ve yüzen çubuk bir arada. */
export const tabsProps = () => ({
  screenOptions: tabsScreenOptions,
  screenLayout: renderTabScene,
  tabBar: renderTabBar,
});

/** Bütün sekmelerin ortak ayarı: senkron şeritli cam başlık, içeriğin üstünde. */
export const tabsScreenOptions = {
  headerTransparent: true,
  sceneStyle: { backgroundColor: colors.background },
  header: ({ options }: { options: { title?: string } }) => (
    <TabsHeader title={options.title ?? ''} />
  ),
};

export interface TabsHeaderProps {
  title: string;
}

export function TabsHeader({ title }: TabsHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const sync = useSyncStatus();

  return (
    <GlassSurface tone="header" style={[styles.container, { paddingTop: insets.top }]}>
      <SyncBanner
        status={sync.status}
        issue={sync.issue}
        pendingCount={sync.pendingCount}
        onPress={() => router.push('/settings/sync-status')}
      />
      <View style={styles.titleBar}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1 },
  container: { borderBottomWidth: 1, borderBottomColor: colors.glassHairline },
  titleBar: { paddingHorizontal: spacing.screen, paddingVertical: spacing.md },
  title: { ...typography.title, color: colors.text },
});
