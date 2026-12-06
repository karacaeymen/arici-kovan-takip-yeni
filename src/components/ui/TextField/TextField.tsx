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

// Saha yazı alanı (TODO.md T0.8, T2.1; tasarım v2): etiket, 56 dp yazı alanı (odaktayken bal
// halkası), isteğe bağlı soldaki ikon (ör. e-posta, arama), açıklama satırı ve ikonlu hata.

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
            focused && styles.inputFocused,
            error ? styles.inputError : null,
            !editable && styles.inputDisabled,
          ]}
        />
      </View>
      {error ? (
        <View style={styles.errorRow}>
          <MaterialCommunityIcons name="alert-circle-outline" size={22} color={colors.danger} />
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { ...typography.bodyStrong, color: colors.text },
  // Odak halkası: kutunun dışında 3 dp bal sarısı çerçeve.
  ring: { borderWidth: 3, borderColor: 'transparent', borderRadius: radius.md + 3, margin: -3 },
  ringFocused: { borderColor: colors.primary },
  icon: {
    position: 'absolute',
    left: spacing.lg,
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
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    color: colors.text,
  },
  inputWithIcon: { paddingLeft: 48 },
  inputFocused: { borderColor: colors.text },
  inputError: { borderColor: colors.danger, borderWidth: 3 },
  inputDisabled: {
    backgroundColor: colors.disabledBackground,
    borderColor: colors.border,
    color: colors.textDisabled,
  },
  hint: { ...typography.caption, color: colors.textMuted },
  errorRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  error: { ...typography.captionStrong, flex: 1, color: colors.danger },
});
