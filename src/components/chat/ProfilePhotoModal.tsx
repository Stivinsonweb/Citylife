import React from 'react';
import { Modal, View, Text, StyleSheet, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { getInitials } from '@/utils';

interface ProfilePhotoModalProps {
  visible: boolean;
  onClose: () => void;
  name: string;
  avatarUri?: string;
}

export const ProfilePhotoModal: React.FC<ProfilePhotoModalProps> = ({
  visible,
  onClose,
  name,
  avatarUri,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Cerrar foto" />
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <X size={22} color="#FFF" />
        </Pressable>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.photo} contentFit="contain" />
        ) : (
          <View style={[styles.photo, styles.initials]}>
            <Text style={[Typography.headlineMedium, { color: '#FFF', fontSize: 48 }]}>
              {getInitials(name)}
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  closeBtn: {
    position: 'absolute',
    top: 52,
    right: Spacing.lg,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  photo: {
    width: '92%',
    height: '62%',
    borderRadius: BorderRadius.xl,
  },
  initials: {
    backgroundColor: '#0057FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
