import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Alert, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Check, ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { PRESET_AVATARS } from '@/constants/avatars';
import { getInitials } from '@/utils';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface AvatarSelectorProps {
  value?: string;
  name: string;
  onChange: (uri: string) => void;
  previewSize?: number;
}

export const AvatarSelector: React.FC<AvatarSelectorProps> = ({
  value,
  name,
  onChange,
  previewSize = 96,
}) => {
  const { colors } = useTheme();
  const radius = previewSize / 2;

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería para subir una foto.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      onChange(result.assets[0].uri);
    }
  };

  const isPresetSelected = (uri: string) => value === uri;
  const isCustomSelected = value && !PRESET_AVATARS.some((a) => a.uri === value);

  return (
    <View style={styles.wrap}>
      <View style={[styles.preview, { width: previewSize, height: previewSize, borderRadius: radius, borderColor: colors.primary }]}>
        {value ? (
          <Image source={{ uri: value }} style={{ width: previewSize, height: previewSize, borderRadius: radius }} contentFit="cover" />
        ) : (
          <View style={[styles.initials, { width: previewSize, height: previewSize, borderRadius: radius, backgroundColor: `${colors.primary}35` }]}>
            <Text style={[Typography.headlineMedium, { color: colors.primary }]}>{getInitials(name)}</Text>
          </View>
        )}
      </View>

      <Text style={[Typography.labelLarge, { color: colors.text, marginTop: Spacing.md }]}>
        Elige tu avatar
      </Text>
      <View style={styles.scrollHint}>
        <Text style={[Typography.bodySmall, { color: colors.textMuted }]}>Desliza para ver más opciones</Text>
        <ChevronRight size={14} color={colors.textMuted} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        nestedScrollEnabled
        style={[styles.scroll, { width: SCREEN_WIDTH - Spacing.xl * 2 }]}
        contentContainerStyle={styles.row}
      >
        {PRESET_AVATARS.map((avatar) => {
          const selected = isPresetSelected(avatar.uri);
          return (
            <Pressable
              key={avatar.id}
              onPress={() => onChange(avatar.uri)}
              style={[
                styles.option,
                { borderColor: selected ? colors.primary : colors.border, backgroundColor: colors.card },
              ]}
            >
              <Image source={{ uri: avatar.uri }} style={styles.optionImage} contentFit="cover" />
              {selected && (
                <View style={[styles.check, { backgroundColor: colors.primary }]}>
                  <Check size={12} color="#FFF" strokeWidth={3} />
                </View>
              )}
              <Text style={[Typography.labelMedium, { color: colors.textSecondary, marginTop: 4 }]} numberOfLines={1}>
                {avatar.label}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={pickFromGallery}
          style={[
            styles.option,
            styles.galleryOption,
            { borderColor: isCustomSelected ? colors.primary : colors.border, backgroundColor: colors.card },
          ]}
        >
          <View style={[styles.galleryIcon, { backgroundColor: `${colors.primary}18` }]}>
            <Camera size={22} color={colors.primary} />
          </View>
          {isCustomSelected && (
            <View style={[styles.check, { backgroundColor: colors.primary }]}>
              <Check size={12} color="#FFF" strokeWidth={3} />
            </View>
          )}
          <Text style={[Typography.labelMedium, { color: colors.textSecondary, marginTop: 4 }]}>Galería</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginBottom: Spacing.md, width: '100%' },
  preview: { borderWidth: 3, overflow: 'hidden' },
  initials: { alignItems: 'center', justifyContent: 'center' },
  scrollHint: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, marginBottom: Spacing.sm },
  scroll: { maxHeight: 120 },
  row: { paddingHorizontal: Spacing.xs, gap: Spacing.sm, paddingBottom: Spacing.sm, paddingRight: Spacing.lg },
  option: {
    width: 76,
    alignItems: 'center',
    padding: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    position: 'relative',
  },
  optionImage: { width: 52, height: 52, borderRadius: 26 },
  galleryOption: { justifyContent: 'flex-start' },
  galleryIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
