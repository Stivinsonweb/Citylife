import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store';
import { getHomeRoute } from '@/utils/roles';

export default function PanelIndex() {
  const user = useAuthStore((s) => s.user);
  return <Redirect href={getHomeRoute(user)} />;
}
