import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { chocoImageService } from '@/services/chocoImageService';
import { ChocoImage } from '@/types/chocoImages';

interface ChocoImagePickerProps {
  selectedUri?: string | null;
  onSelect: (uri: string) => void;
}

export const ChocoImagePicker: React.FC<ChocoImagePickerProps> = ({ selectedUri, onSelect }) => {
  const { colors } = useTheme();
  const [images, setImages] = useState<ChocoImage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    chocoImageService
      .getPostSuggestions()
      .then(setImages)
      .catch(() => setImages(chocoImageService.getFallback('posts')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Text style={[Typography.labelLarge, { color: colors.textSecondary, marginBottom: Spacing.sm }]}>
        Imágenes del Chocó · desliza →
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator nestedScrollEnabled contentContainerStyle={styles.row}>
        {images.map((img) => {
          const selected = selectedUri === img.url;
          return (
            <Pressable
              key={img.id}
              onPress={() => onSelect(img.url)}
              style={[styles.item, { borderColor: selected ? colors.primary : colors.border }]}
            >
              <Image source={{ uri: img.url }} style={styles.thumb} contentFit="cover" />
              {selected && (
                <View style={[styles.check, { backgroundColor: colors.primary }]}>
                  <Check size={12} color="#FFF" strokeWidth={3} />
                </View>
              )}
              <Text style={[Typography.labelMedium, { color: colors.textMuted, marginTop: 4 }]} numberOfLines={1}>
                {img.title.slice(0, 18)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginTop: Spacing.md, marginBottom: Spacing.sm },
  loading: { paddingVertical: Spacing.lg, alignItems: 'center' },
  row: { paddingRight: Spacing.lg, gap: Spacing.sm },
  item: {
    width: 100,
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xs,
  },
  thumb: { width: 88, height: 88, borderRadius: BorderRadius.md },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
