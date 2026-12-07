import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppLogo } from '../../../components/ui/AppLogo/AppLogo';
import { colors, radius, shadows, spacing, typography } from '../../../theme';

// Giriş ekranlarının ortak düzeni (tasarım v2): üstte logo, ortada beyaz kart içinde başlık,
// açıklama ve form; kartın altında isteğe bağlı ek (ör. "E-postayı değiştir").

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  /** Açıklamanın altında, kartın içinde (ör. kodun gönderildiği adres). */
  meta?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({ title, subtitle, meta, children, footer }: AuthLayoutProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <AppLogo />
          <View style={styles.main}>
            <View style={styles.card}>
              <View style={styles.header}>
                <Text accessibilityRole="header" style={styles.title}>
                  {title}
                </Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
                {meta}
              </View>
              {children}
            </View>
            {footer}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.screen, paddingTop: spacing.xxl, gap: spacing.xl },
  main: { flex: 1, justifyContent: 'center', gap: spacing.lg },
  card: {
    padding: spacing.xl,
    gap: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  header: { gap: spacing.sm },
  title: { ...typography.title, color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted },
});
