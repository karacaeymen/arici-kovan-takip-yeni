import { useLocalSearchParams } from 'expo-router';

import { OtpVerifyScreen } from '@/features/auth/screens/OtpVerifyScreen';

export default function OtpVerifyRoute() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  return <OtpVerifyScreen email={typeof email === 'string' ? email : ''} />;
}
