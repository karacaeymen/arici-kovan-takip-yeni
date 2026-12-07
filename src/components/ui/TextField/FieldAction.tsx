import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet } from 'react-native';

import { colors, CONTROL_HEIGHT, radius } from '../../../theme';
import type { IconName } from '../Button/Button';

/** Yazı alanının sağındaki ikon düğmesi (ör. sesli not mikrofonu). */
export interface TextFieldAction {
  icon: IconName;
  /** Ekran okuyucu etiketi, ör. "Sesle yaz". */
  label: string;
  onPress: () => void;
  /** Etkinken (ör. dinlerken) bal sarısı zeminle gösterilir. */
  active?: boolean;
}

/** Alanın içinde, sağda; tam alan yüksekliğinde dokunma alanı (eldivenle basılabilir). */
export const FIELD_ACTION_WIDTH = CONTROL_HEIGHT;

export function FieldAction({ icon, label, onPress, active = false }: TextFieldAction) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      hitSlop={4}
      style={styles.touch}
    >
      {({ pressed }) => (
        <MaterialCommunityIcons
          name={icon}
          size={26}
          color={active ? colors.onPrimary : colors.text}
          style={[styles.icon, active && styles.active, pressed && styles.pressed]}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touch: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: FIELD_ACTION_WIDTH,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { padding: 7, borderRadius: radius.full, overflow: 'hidden' },
  active: { backgroundColor: colors.primary },
  pressed: { opacity: 0.6 },
});
