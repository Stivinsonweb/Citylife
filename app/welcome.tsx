import React, { useCallback } from 'react';
import { router, Href } from 'expo-router';
import { WelcomeAnimation } from '@/components/common/WelcomeAnimation';
import { useAuthStore } from '@/store';
import { getHomeRoute } from '@/utils/roles';

export default function WelcomeScreen() {
  const user = useAuthStore((s) => s.user);

  const finish = useCallback(() => {
    router.replace(getHomeRoute(user) as Href);
  }, [user]);

  return <WelcomeAnimation onFinish={finish} />;
}
