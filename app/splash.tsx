import React from 'react';

import { router } from 'expo-router';

import { WelcomeAnimation } from '@/components/common/WelcomeAnimation';



export default function SplashScreen() {

  return (

    <WelcomeAnimation onFinish={() => router.replace('/onboarding')} />

  );

}

