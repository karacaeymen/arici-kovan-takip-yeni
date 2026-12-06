import { useLocalSearchParams } from 'expo-router';

import { ApiaryEditScreen } from '@/features/apiary/screens/ApiaryEditScreen';

export default function ApiaryEditRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ApiaryEditScreen id={id} />;
}
