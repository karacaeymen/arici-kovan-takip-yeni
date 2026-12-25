import { useLocalSearchParams } from 'expo-router';

import { TaskDetailScreen } from '@/features/calendar/screens/TaskDetailScreen';

// Görev detayı; `id` görevin kimliğidir.
export default function TaskDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TaskDetailScreen id={id} />;
}
