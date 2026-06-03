import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { CreateEventPayload } from '@/types';

interface CreateEventModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateEventPayload) => Promise<void>;
}

export const CreateEventModal: React.FC<CreateEventModalProps> = ({ visible, onClose, onSubmit }) => {
  const { colors } = useTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setTitle('');
    setDescription('');
    setDate('');
    setTime('');
    setLocation('');
  };

  const handleSubmit = async () => {
    if (!title.trim() || !date.trim() || !time.trim() || !location.trim()) return;
    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        date: date.trim(),
        time: time.trim(),
        location: location.trim(),
      });
      reset();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[Typography.titleLarge, { color: colors.text }]}>Crear evento</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <X size={24} color={colors.text} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.form}>
          <Text style={[Typography.bodySmall, { color: colors.textMuted, marginBottom: Spacing.lg }]}>
            Indica de qué trata, cuándo y dónde será. La ubicación se geocodifica y aparecerá en el mapa con rutas.
          </Text>
          <Field label="Título / sobre qué" value={title} onChangeText={setTitle} placeholder="Festival comunitario, feria..." colors={colors} />
          <Field label="Descripción" value={description} onChangeText={setDescription} placeholder="Detalles del evento" colors={colors} multiline />
          <Field label="Fecha" value={date} onChangeText={setDate} placeholder="15 Jun 2026" colors={colors} />
          <Field label="Hora" value={time} onChangeText={setTime} placeholder="6:00 p. m." colors={colors} />
          <Field label="Lugar / ubicación" value={location} onChangeText={setLocation} placeholder="Plaza Cívica, Quibdó" colors={colors} />
          <PrimaryButton label={saving ? 'Publicando...' : 'Publicar evento'} onPress={handleSubmit} disabled={saving} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  colors,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  colors: ReturnType<typeof useTheme>['colors'];
  multiline?: boolean;
}) {
  return (
    <View style={{ marginBottom: Spacing.md }}>
      <Text style={[Typography.labelLarge, { color: colors.text, marginBottom: 6 }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        style={[
          styles.input,
          {
            color: colors.text,
            borderColor: colors.border,
            backgroundColor: colors.card,
            minHeight: multiline ? 80 : 48,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing['3xl'],
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  form: { padding: Spacing.xl, paddingBottom: Spacing['3xl'] },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
  },
});
