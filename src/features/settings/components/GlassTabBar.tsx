import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassSurface } from '../../../components/ui/GlassSurface/GlassSurface';
import { colors, radius, shadows, spacing, TAB_BAR_HEIGHT, typography } from '../../../theme';

// Yüzen cam sekme çubuğu (tasarım v4 "Bal, cam"): ekranın altında, kenarlardan içeride, hap
// biçiminde ve yarı saydam; içerik altından bulanık geçer. Etkin sekme açık bal zeminli.
// `(tabs)/_layout.tsx` bunu `tabBar` olarak verir (TabsHeader.tsx → `renderTabBar`).

const ITEM_GAP = 4;
const PADDING = 6;

export function GlassTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + spacing.sm }]}>
      <GlassSurface tone="bar" style={styles.bar}>
        {state.routes.map((route, index) => {
          const options = descriptors[route.key]?.options ?? {};
          const focused = state.index === index;
          const label = options.title ?? route.name;
          const color = focused ? colors.onPrimarySoft : colors.textMuted;
          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              style={({ pressed }) => [
                styles.item,
                focused && styles.itemFocused,
                pressed && !focused && styles.itemPressed,
              ]}
            >
              {options.tabBarIcon?.({ focused, color, size: 24 })}
              <Text style={[styles.label, { color }]}>{label}</Text>
            </Pressable>
          );
        })}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
    borderRadius: radius.full,
    ...shadows.floating,
  },
  bar: {
    height: TAB_BAR_HEIGHT,
    flexDirection: 'row',
    gap: ITEM_GAP,
    padding: PADDING,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: radius.full,
  },
  itemFocused: { backgroundColor: colors.primarySoft },
  itemPressed: { backgroundColor: colors.surfaceAlt },
  label: typography.label,
});
