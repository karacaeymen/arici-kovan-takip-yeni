import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Redirect, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';
import { AuthLayout } from '../components/AuthLayout';
import { OtpCodeInput } from '../components/OtpCodeInput';
import { ResendCodeButton } from '../components/ResendCodeButton';
import { useOtpVerify } from '../hooks/useOtpVerify';

export interface OtpVerifyScreenProps {
  /** Kodun gönderildiği e-posta adresi; giriş ekranından gelir. */
  email: string;
}

/**
 * E-postayla gelen kodu doğrular. Başarılı olunca oturum açılır; ana sayfaya yönlendirmeyi oturum
 * kapısı (`(auth)` düzenindeki `SessionGate`) yapar.
 */
export function OtpVerifyScreen({ email }: OtpVerifyScreenProps) {
  if (!email) return <Redirect href="/login" />;
  return <OtpVerifyForm email={email} />;
}

function OtpVerifyForm({ email }: OtpVerifyScreenProps) {
  const router = useRouter();
  const otp = useOtpVerify(email);

  const address = (
    <View style={styles.addressRow}>
      <View style={styles.address}>
        <MaterialCommunityIcons name="email-outline" size={18} color={colors.onPrimarySoft} />
        <Text style={styles.addressText}>{email}</Text>
      </View>
    </View>
  );

  return (
    <AuthLayout
      title={t('auth.otp.title')}
      subtitle={t('auth.otp.subtitle', { email })}
      meta={address}
      footer={
        <Button
          variant="text"
          icon="arrow-left"
          label={t('auth.otp.changeEmail')}
          onPress={() => router.back()}
        />
      }
    >
      <OtpCodeInput
        label={t('auth.otp.codeLabel')}
        value={otp.code}
        length={otp.codeLength}
        onChange={otp.changeCode}
        onComplete={(code) => void otp.verify(code)}
        error={otp.error ? t(`auth.errors.${otp.error}`) : null}
        editable={!otp.verifying}
      />
      <Text style={styles.hint}>{t('auth.otp.spamHint')}</Text>
      {otp.resent ? <Text style={styles.notice}>{t('auth.otp.resent')}</Text> : null}
      <View style={styles.actions}>
        <Button
          label={t('auth.otp.submit')}
          icon="check-circle-outline"
          onPress={() => void otp.verify()}
          disabled={otp.code.length < otp.codeLength}
          loading={otp.verifying}
        />
        <ResendCodeButton
          secondsLeft={otp.secondsLeft}
          onPress={() => void otp.resend()}
          sending={otp.resending}
        />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  addressRow: { flexDirection: 'row' },
  address: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.warningBackground,
  },
  addressText: { ...typography.captionStrong, flexShrink: 1, color: colors.onPrimarySoft },
  hint: { ...typography.caption, color: colors.textMuted },
  notice: { ...typography.captionStrong, color: colors.success },
  actions: { gap: spacing.md },
});
