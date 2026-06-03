import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View, ViewStyle } from 'react-native';
import { Image, ImageContentFit } from 'expo-image';
import { CHOCO_SLIDER_IMAGES, SLIDER_FALLBACK_URI } from '@/constants/sliderImages';

interface SliderImageProps {
  uri: string;
  style?: ViewStyle;
  contentFit?: ImageContentFit;
  fallbackUri?: string;
}

const FALLBACK_CHAIN = [
  SLIDER_FALLBACK_URI,
  CHOCO_SLIDER_IMAGES.beach,
  CHOCO_SLIDER_IMAGES.whales,
  CHOCO_SLIDER_IMAGES.river,
];

export { SLIDER_FALLBACK_URI, CHOCO_SLIDER_IMAGES };

export const SliderImage: React.FC<SliderImageProps> = ({
  uri,
  style,
  contentFit = 'cover',
  fallbackUri = SLIDER_FALLBACK_URI,
}) => {
  const [src, setSrc] = useState(uri || fallbackUri);
  const [failed, setFailed] = useState(false);
  const flat = StyleSheet.flatten(style) ?? {};

  useEffect(() => {
    setSrc(uri || fallbackUri);
    setFailed(false);
  }, [uri, fallbackUri]);

  const handleError = () => {
    const chain = [uri, fallbackUri, ...FALLBACK_CHAIN].filter(Boolean);
    const currentIdx = chain.indexOf(src);
    const next = chain[currentIdx + 1];
    if (next && next !== src) {
      setSrc(next);
      return;
    }
    setFailed(true);
  };

  if (Platform.OS === 'web') {
    return (
      <View style={[StyleSheet.absoluteFillObject, { position: 'relative' }, flat]}>
        {!failed ? (
          <img
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            crossOrigin="anonymous"
            onError={handleError}
            style={{
              width: '100%',
              height: '100%',
              objectFit: contentFit === 'cover' ? 'cover' : 'contain',
              display: 'block',
            }}
          />
        ) : (
          <View
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#1E3A5F',
            }}
          />
        )}
      </View>
    );
  }

  return (
    <Image
      source={{ uri: src }}
      style={[StyleSheet.absoluteFillObject, flat]}
      contentFit={contentFit}
      transition={200}
      cachePolicy="memory-disk"
      onError={handleError}
    />
  );
};
