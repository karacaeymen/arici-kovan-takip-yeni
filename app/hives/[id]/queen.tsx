import { useLocalSearchParams } from 'expo-router';

import { QueenHistoryScreen } from '@/features/queen/screens/QueenHistoryScreen';

export default function QueenHistoryRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <QueenHistoryScreen hiveId={id} />;
}
