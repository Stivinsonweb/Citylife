import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { X, Send, ImageIcon, BarChart3, Type } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { CreatePostPayload, PostType, User } from '@/types';
import { getInitials } from '@/utils';
import { ChocoImagePicker } from '@/components/feed/ChocoImagePicker';
import { postImageService } from '@/services/postImageService';

interface CreatePostBoxProps {
  user: User;
  onPublish: (payload: CreatePostPayload) => Promise<void>;
  modalVisible?: boolean;
  onModalVisibleChange?: (visible: boolean) => void;
  onOpenRequest?: () => boolean;
}

const MODES: { key: PostType; label: string; icon: typeof Type }[] = [
  { key: 'text', label: 'Texto', icon: Type },
  { key: 'image', label: 'Foto', icon: ImageIcon },
  { key: 'poll', label: 'Encuesta', icon: BarChart3 },
];

export const CreatePostBox: React.FC<CreatePostBoxProps> = ({
  user,
  onPublish,
  modalVisible: controlledVisible,
  onModalVisibleChange,
  onOpenRequest,
}) => {
  const { colors, shadows } = useTheme();
  const [internalVisible, setInternalVisible] = useState(false);
  const [mode, setMode] = useState<PostType>('text');
  const [content, setContent] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [publishing, setPublishing] = useState(false);
  const [preparingImage, setPreparingImage] = useState(false);

  const modalVisible = controlledVisible ?? internalVisible;
  const setModalVisible = (visible: boolean) => {
    onModalVisibleChange?.(visible);
    if (controlledVisible === undefined) setInternalVisible(visible);
    if (!visible) resetForm();
  };

  const resetForm = () => {
    setMode('text');
    setContent('');
    setImageUri(null);
    setPollQuestion('');
    setPollOptions(['', '']);
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería para subir fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.55,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled && result.assets[0]) {
      setPreparingImage(true);
      try {
        const prepared = await postImageService.preparePreview(result.assets[0].uri);
        setImageUri(prepared);
        setMode('image');
      } catch (error) {
        Alert.alert(
          'Imagen muy grande',
          error instanceof Error ? error.message : 'No se pudo preparar la foto.',
        );
      } finally {
        setPreparingImage(false);
      }
    }
  };

  const publish = async () => {
    if (publishing) return;
    if (mode === 'text' && !content.trim()) return;
    if (mode === 'image' && !imageUri) {
      Alert.alert('Foto requerida', 'Selecciona una imagen para publicar.');
      return;
    }
    if (mode === 'poll') {
      const opts = pollOptions.filter((o) => o.trim());
      if (!pollQuestion.trim() || opts.length < 2) {
        Alert.alert('Encuesta incompleta', 'Escribe la pregunta y al menos 2 opciones.');
        return;
      }
    }

    setPublishing(true);
    try {
      await onPublish({
        authorId: user.id,
        authorName: user.name,
        authorAvatar: user.avatar,
        authorCity: user.city,
        type: mode,
        content: mode === 'poll' ? pollQuestion.trim() : content.trim(),
        image: mode === 'image' ? imageUri ?? undefined : undefined,
        pollQuestion: mode === 'poll' ? pollQuestion.trim() : undefined,
        pollOptions: mode === 'poll' ? pollOptions.filter((o) => o.trim()) : undefined,
      });
      resetForm();
      setModalVisible(false);
    } catch (error) {
      Alert.alert(
        'No se pudo publicar',
        error instanceof Error ? error.message : 'Intenta de nuevo con otra imagen o solo texto.',
      );
    } finally {
      setPublishing(false);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => {
          if (onOpenRequest && !onOpenRequest()) return;
          setModalVisible(true);
        }}
        style={[styles.box, { backgroundColor: colors.card }, shadows.sm]}
      >
        {user.avatar ? (
          <Image source={{ uri: user.avatar }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
            <Text style={[Typography.labelMedium, { color: '#FFF' }]}>{getInitials(user.name)}</Text>
          </View>
        )}
        <Text style={[Typography.bodyMedium, { color: colors.textMuted, flex: 1, marginLeft: Spacing.md }]}>
          ¿Qué está pasando en tu ciudad?
        </Text>
        <View style={[styles.publishChip, { backgroundColor: colors.primary }]}>
          <Text style={[Typography.labelMedium, { color: '#FFF' }]}>Publicar</Text>
        </View>
      </Pressable>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: colors.background }]}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setModalVisible(false)}>
                <X size={22} color={colors.text} />
              </Pressable>
              <Text style={[Typography.titleMedium, { color: colors.text }]}>Nueva publicación</Text>
              <Pressable
                onPress={() => void publish()}
                disabled={publishing}
                style={[styles.sendFab, { backgroundColor: colors.primary, opacity: publishing ? 0.6 : 1 }]}
              >
                <Send size={18} color="#FFF" />
              </Pressable>
            </View>

            <View style={styles.modeRow}>
              {MODES.map(({ key, label, icon: Icon }) => (
                <Pressable
                  key={key}
                  onPress={() => setMode(key)}
                  style={[
                    styles.modeChip,
                    { backgroundColor: mode === key ? colors.primary : colors.card, borderColor: colors.border },
                  ]}
                >
                  <Icon size={16} color={mode === key ? '#FFF' : colors.textSecondary} />
                  <Text style={[Typography.labelMedium, { color: mode === key ? '#FFF' : colors.text, marginLeft: 6 }]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalAuthor}>
                {user.avatar ? (
                  <Image source={{ uri: user.avatar }} style={styles.avatar} contentFit="cover" />
                ) : (
                  <View style={[styles.avatar, styles.initials, { backgroundColor: colors.primary }]}>
                    <Text style={[Typography.labelMedium, { color: '#FFF' }]}>{getInitials(user.name)}</Text>
                  </View>
                )}
                <View>
                  <Text style={[Typography.titleMedium, { color: colors.text }]}>{user.name}</Text>
                  <Text style={[Typography.bodySmall, { color: colors.textMuted }]}>{user.city}</Text>
                </View>
              </View>

              {mode === 'poll' ? (
                <>
                  <TextInput
                    value={pollQuestion}
                    onChangeText={setPollQuestion}
                    placeholder="¿Cuál es tu pregunta?"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.input, { color: colors.text }]}
                  />
                  {pollOptions.map((opt, index) => (
                    <TextInput
                      key={index}
                      value={opt}
                      onChangeText={(text) => {
                        const next = [...pollOptions];
                        next[index] = text;
                        setPollOptions(next);
                      }}
                      placeholder={`Opción ${index + 1}`}
                      placeholderTextColor={colors.textMuted}
                      style={[styles.pollInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
                    />
                  ))}
                  {pollOptions.length < 4 && (
                    <Pressable
                      onPress={() => setPollOptions([...pollOptions, ''])}
                      style={[styles.addOption, { borderColor: colors.primary }]}
                    >
                      <Text style={[Typography.labelLarge, { color: colors.primary }]}>+ Agregar opción</Text>
                    </Pressable>
                  )}
                </>
              ) : (
                <>
                  <TextInput
                    value={content}
                    onChangeText={setContent}
                    placeholder="Comparte con tu comunidad..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    style={[styles.input, { color: colors.text }]}
                  />
                  {mode === 'image' && (
                    <>
                      <ChocoImagePicker
                        selectedUri={imageUri}
                        onSelect={(uri) => {
                          setImageUri(uri);
                          setMode('image');
                        }}
                      />
                      <Pressable
                        onPress={pickImage}
                        disabled={preparingImage}
                        style={[styles.imagePicker, { borderColor: colors.border, backgroundColor: colors.card }]}
                      >
                        <ImageIcon size={22} color={colors.primary} />
                        <Text style={[Typography.labelLarge, { color: colors.primary, marginLeft: 8 }]}>
                          {preparingImage ? 'Comprimiendo…' : imageUri ? 'Cambiar foto' : 'Subir desde galería'}
                        </Text>
                      </Pressable>
                      {imageUri ? (
                        <Image source={{ uri: imageUri }} style={styles.preview} contentFit="cover" />
                      ) : null}
                    </>
                  )}
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
  },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  initials: { alignItems: 'center', justifyContent: 'center' },
  publishChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modal: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    maxHeight: '88%',
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  sendFab: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.lg },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  modalAuthor: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.lg },
  input: {
    fontFamily: 'Inter_400Regular',
    fontSize: 18,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: Spacing.md,
  },
  pollInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
  },
  addOption: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  imagePicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    marginBottom: Spacing.md,
  },
  preview: {
    width: '100%',
    height: 200,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
});
