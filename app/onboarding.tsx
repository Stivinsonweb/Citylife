import React, { useRef, useState } from 'react';

import {

  View,

  Text,

  StyleSheet,

  Dimensions,

  FlatList,

  Pressable,

  NativeSyntheticEvent,

  NativeScrollEvent,

} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';

import { router, Href } from 'expo-router';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';

import { SliderImage } from '@/components/common/SliderImage';

import { Typography, Spacing } from '@/theme';

import { ONBOARDING_SLIDES } from '@/data/mockData';

import { useAppStore, useAuthStore } from '@/store';

import { getHomeRoute } from '@/utils/roles';



const { width, height: SCREEN_HEIGHT } = Dimensions.get('window');



export default function OnboardingScreen() {

  const [currentIndex, setCurrentIndex] = useState(0);

  const flatListRef = useRef<FlatList>(null);

  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);



  const goToSlide = (index: number) => {

    setCurrentIndex(index);

    flatListRef.current?.scrollToOffset({ offset: index * width, animated: true });

  };



  const finishOnboarding = () => {

    completeOnboarding();

    const user = useAuthStore.getState().user;

    router.replace(isAuthenticated ? (getHomeRoute(user) as Href) : '/(auth)/login');

  };



  const handleNext = () => {

    if (currentIndex < ONBOARDING_SLIDES.length - 1) {

      goToSlide(currentIndex + 1);

      return;

    }

    finishOnboarding();

  };



  const handleSkip = () => {

    finishOnboarding();

  };



  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {

    const index = Math.round(e.nativeEvent.contentOffset.x / width);

    setCurrentIndex(index);

  };



  return (

    <View style={styles.container}>

      <FlatList

        ref={flatListRef}

        style={styles.list}

        data={ONBOARDING_SLIDES}

        horizontal

        pagingEnabled

        bounces={false}

        showsHorizontalScrollIndicator={false}

        onMomentumScrollEnd={onScrollEnd}

        keyExtractor={(item) => item.id}

        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}

        renderItem={({ item }) => (

          <View style={[styles.slide, { width, height: SCREEN_HEIGHT }]}>

            <SliderImage

              uri={typeof item.image === 'string' ? item.image : ''}

              style={styles.image}

              contentFit={item.imageFit ?? 'cover'}

            />

            <LinearGradient

              colors={['rgba(15,23,42,0.1)', 'rgba(15,23,42,0.95)']}

              style={styles.gradient}

            />

            <View style={styles.textContent}>

              <Text style={[Typography.displayMedium, styles.title]}>{item.title}</Text>

              <Text style={[Typography.bodyLarge, styles.subtitle]}>{item.subtitle}</Text>

            </View>

          </View>

        )}

      />



      <View style={styles.footer} pointerEvents="box-none">

        <View style={styles.dots}>

          {ONBOARDING_SLIDES.map((_, i) => (

            <Pressable key={i} onPress={() => goToSlide(i)}>

              <View style={[styles.dot, i === currentIndex && styles.dotActive]} />

            </Pressable>

          ))}

        </View>

        <PrimaryButton

          label={currentIndex === ONBOARDING_SLIDES.length - 1 ? 'Comenzar' : 'Continuar'}

          onPress={handleNext}

        />

        {currentIndex < ONBOARDING_SLIDES.length - 1 && (

          <Pressable onPress={handleSkip} style={styles.skip}>

            <Text style={[Typography.labelLarge, { color: 'rgba(255,255,255,0.6)' }]}>Omitir</Text>

          </Pressable>

        )}

      </View>

    </View>

  );

}



const styles = StyleSheet.create({

  container: { flex: 1, backgroundColor: '#0F172A' },

  list: { flex: 1 },

  slide: { backgroundColor: '#0F172A', position: 'relative', overflow: 'hidden' },

  image: {},

  gradient: { ...StyleSheet.absoluteFillObject, top: '40%' },

  textContent: {

    position: 'absolute',

    bottom: 210,

    left: Spacing.xl,

    right: Spacing.xl,

  },

  title: { color: '#FFF' },

  subtitle: { color: 'rgba(255,255,255,0.8)', marginTop: Spacing.md },

  footer: {

    position: 'absolute',

    bottom: 0,

    left: 0,

    right: 0,

    padding: Spacing.xl,

    paddingBottom: 48,

    zIndex: 100,

    elevation: 100,

  },

  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: Spacing.xl, gap: 8 },

  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)' },

  dotActive: { width: 24, backgroundColor: '#0057FF' },

  skip: { alignItems: 'center', marginTop: Spacing.lg },

});


