import { Redirect } from 'expo-router';
import { useAuthStore, useAppStore } from '@/store';
import { getHomeRoute } from '@/utils/roles';

export default function Index() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const user = useAuthStore((s) => s.user);
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);

  if (isLoading) return null;

  if (!onboardingComplete) return <Redirect href="/splash" />;
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;
  return <Redirect href={getHomeRoute(user)} />;
}
