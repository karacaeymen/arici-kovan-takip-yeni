import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassSurface } from '../../../components/ui/GlassSurface/GlassSurface';
import { Hexagon } from '../../../components/ui/Hexagon/Hexagon';
import { Pop } from '../../../components/ui/Motion/Pop';
import {
  colors,
  PRESS_SCALE,
  radius,
  shadows,
  spacing,
  TAB_BAR_HEIGHT,
  typography,
} from '../../../theme';

// Yüzen cam sekme çubuğu (tasarım v4 "Bal, cam", v5 "Petek ve cam"): ekranın altında, kenarlardan
// içeride, hap biçiminde ve yarı saydam; içerik altından bulanık geçer. Etkin sekmenin ikonu bal
// geçişli bir altıgenin içindedir ve seçilince zıplar; adı koyu, diğerleri soluk yazılır. Dört sekme
// dar telefonda ya da büyük yazıda sığmazsa ad küçülür, ikinci satıra geçmez.
// `(tabs)/_layout.tsx` bunu `tabBar` olarak verir (TabsHeader.tsx → `renderTabBar`).

const ITEM_GAP = 4;
const PADDING = 6;
const HEX_W = 38;
const HEX_H = 42;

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
          const color = focused ? colors.text : colors.textMuted;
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
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
            >
              <Pop active={focused}>
                <Hexagon size={HEX_W} height={HEX_H} fill={focused ? 'honey' : 'transparent'}>
                  {options.tabBarIcon?.({ focused, color, size: 22 })}
                </Hexagon>
              </Pop>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, { color }]}>
                {label}
              </Text>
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
    left: spacing.lg,
    right: spacing.lg,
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
    gap: 1,
    borderRadius: radius.full,
  },
  itemPressed: { transform: [{ scale: PRESS_SCALE }] },
  label: { ...typography.label, fontSize: 12, lineHeight: 15 },
});
