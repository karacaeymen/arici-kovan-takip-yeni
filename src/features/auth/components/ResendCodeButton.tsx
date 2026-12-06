import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';

// "Kodu tekrar gönder" (tasarım v2: ikincil düğme). Bekleme süresi bitene kadar düğme kapalıdır
// ve üzerinde geri sayım yazar.

export interface ResendCodeButtonProps {
  secondsLeft: number;
  onPress: () => void;
  sending?: boolean;
}

export function ResendCodeButton({ secondsLeft, onPress, sending }: ResendCodeButtonProps) {
  const waiting = secondsLeft > 0;
  return (
    <Button
      variant="secondary"
      icon="refresh"
      label={waiting ? t('auth.otp.resendIn', { seconds: secondsLeft }) : t('auth.otp.resend')}
      onPress={onPress}
      disabled={waiting}
      loading={sending}
    />
  );
}
