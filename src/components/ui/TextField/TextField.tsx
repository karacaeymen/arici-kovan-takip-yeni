import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import {
  type KeyboardTypeOptions,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';

import {
  colors,
  CONTROL_BORDER,
  CONTROL_HEIGHT,
  radius,
  spacing,
  typography,
} from '../../../theme';
import type { IconName } from '../Button/Button';
import { FIELD_ACTION_WIDTH, FieldAction, type TextFieldAction } from './FieldAction';
import { FieldMessage } from './FieldMessage';

// Saha yazı alanı (TODO.md T0.8, T2.1; tasarım v5 hap biçimli cam kutu): etiket, 56 dp yazı alanı (odaktayken bal
// halkası), isteğe bağlı soldaki ikon (ör. e-posta, arama), sağdaki ikon düğmesi (ör. sesli not),
// açıklama satırı ve ikonlu hata.

export interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** Alanın altında soluk açıklama (ör. "Ör. 39,9334"); hata varken gizlenir. */
  hint?: string;
  onSubmit?: () => void;
  error?: string | null;
  editable?: boolean;
  maxLength?: number;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  /** Telefonun otomatik doldurması için (ör. `email`). */
  autoComplete?: TextInputProps['autoComplete'];
  /** iOS otomatik doldurma türü (ör. `emailAddress`). */
  textContentType?: TextInputProps['textContentType'];
  /** Kutunun solundaki ikon (ör. `email-outline`). */
  icon?: IconName;
  /** Kutunun sağındaki ikon düğmesi (ör. sesli not mikrofonu). */
  action?: TextFieldAction;
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  hint,
  onSubmit,
  error,
  editable = true,
  maxLength,
  keyboardType,
  autoCapitalize = 'sentences',
  autoComplete,
  textContentType,
  icon,
  action,
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.ring, focused && !error && styles.ringFocused]}>
        {icon ? (
          <View pointerEvents="none" style={styles.icon}>
            <MaterialCommunityIcons name={icon} size={24} color={colors.textMuted} />
          </View>
        ) : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={hint}
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          textContentType={textContentType}
          returnKeyType="done"
          editable={editable}
          maxLength={maxLength}
          style={[
            styles.input,
            icon ? styles.inputWithIcon : null,
            action ? styles.inputWithAction : null,
            focused && styles.inputFocused,
            error ? styles.inputError : null,
            !editable && styles.inputDisabled,
          ]}
        />
        {action ? <FieldAction {...action} /> : null}
      </View>
      <FieldMessage error={error} hint={hint} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { ...typography.bodyStrong, color: colors.text },
  // Odak halkası: kutunun dışında 3 dp bal sarısı çerçeve.
  ring: { borderWidth: 3, borderColor: 'transparent', borderRadius: radius.full, margin: -3 },
  ringFocused: { borderColor: colors.primary },
  icon: {
    position: 'absolute',
    left: 18,
    top: 0,
    bottom: 0,
    zIndex: 1,
    justifyContent: 'center',
  },
  input: {
    ...typography.body,
    minHeight: CONTROL_HEIGHT,
    borderWidth: CONTROL_BORDER,
    borderColor: colors.borderStrong,
    borderRadius: radius.full,
    backgroundColor: colors.glassButtonPressed,
    paddingHorizontal: spacing.screen,
    color: colors.text,
  },
  inputWithIcon: { paddingLeft: 52 },
  inputWithAction: { paddingRight: FIELD_ACTION_WIDTH },
  inputFocused: { borderColor: colors.text },
  inputError: { borderColor: colors.danger, borderWidth: 3 },
  inputDisabled: {
    backgroundColor: colors.disabledBackground,
    borderColor: colors.border,
    color: colors.textDisabled,
  },
});
