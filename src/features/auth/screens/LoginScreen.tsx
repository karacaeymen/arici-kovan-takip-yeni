import { useRouter } from 'expo-router';

import { Button } from '../../../components/ui/Button/Button';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { AuthLayout } from '../components/AuthLayout';
import { useLogin } from '../hooks/useLogin';

/** E-postayla giriş: adresi al, e-postayla kod gönder, doğrulama ekranına geç. */
export function LoginScreen() {
  const router = useRouter();
  const { email, changeEmail, error, sending, submit } = useLogin();

  const handleSubmit = async () => {
    const address = await submit();
    if (address) router.push({ pathname: '/otp-verify', params: { email: address } });
  };

  return (
    <AuthLayout title={t('auth.login.title')} subtitle={t('auth.login.subtitle')}>
      <TextField
        label={t('auth.login.emailLabel')}
        placeholder={t('auth.login.emailPlaceholder')}
        value={email}
        onChangeText={changeEmail}
        onSubmit={() => void handleSubmit()}
        error={error ? t(`auth.errors.${error}`) : null}
        editable={!sending}
        icon="email-outline"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Button
        label={t('auth.login.submit')}
        icon="send-outline"
        onPress={() => void handleSubmit()}
        disabled={email.trim().length === 0}
        loading={sending}
      />
    </AuthLayout>
  );
}
