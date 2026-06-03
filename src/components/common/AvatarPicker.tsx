import React, { useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius } from '@/theme';
import { getInitials } from '@/utils';

interface AvatarPickerProps {
  uri?: string;
  name: string;
  size?: number;
  onChange: (uri: string | undefined) => void;
  editable?: boolean;
  borderColor?: string;
  showHint?: boolean;
}

export const AvatarPicker: React.FC<AvatarPickerProps> = ({
  uri,
  name,
  size = 96,
  onChange,
  editable = true,
  borderColor,
  showHint = true,
}) => {
  const { colors } = useTheme();

  const pickImage = async () => {
    if (!editable) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería para elegir una foto.');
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

  const radius = size / 2;

  return (
    <Pressable onPress={pickImage} disabled={!editable} style={{ alignItems: 'center' }}>
      <View
        style={[
          styles.wrap,
          {
            width: size,
            height: size,
            borderRadius: radius,
            borderColor: borderColor ?? 'rgba(255,255,255,0.3)',
          },
        ]}
      >
        {uri ? (
          <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius }} contentFit="cover" />
        ) : (
          <View style={[styles.initials, { width: size, height: size, borderRadius: radius, backgroundColor: `${colors.primary}40` }]}>
            <Text style={[Typography.headlineMedium, { color: '#FFF' }]}>{getInitials(name)}</Text>
          </View>
        )}
        {editable && (
          <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <Camera size={14} color="#FFF" />
          </View>
        )}
      </View>
      {editable && showHint && (
        <Text style={[Typography.labelMedium, { color: colors.textMuted, marginTop: 8 }]}>
          Toca para cambiar foto
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  initials: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#000',
  },
});
