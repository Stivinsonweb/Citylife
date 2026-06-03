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
import { CreateTourismPayload } from '@/types';

const CATEGORIES = ['Hotel', 'Hostal', 'Lugar turístico', 'Guía local', 'Experiencia'];

interface CreateTourismModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateTourismPayload) => Promise<void>;
}

export const CreateTourismModal: React.FC<CreateTourismModalProps> = ({ visible, onClose, onSubmit }) => {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName('');
    setCategory(CATEGORIES[0]);
    setDescription('');
    setLocation('');
  };

  const handleSubmit = async () => {
    if (!name.trim() || !location.trim()) return;
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        category,
        description: description.trim(),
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
          <Text style={[Typography.titleLarge, { color: colors.text }]}>Publicar turismo</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <X size={24} color={colors.text} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.form}>
          <Text style={[Typography.bodySmall, { color: colors.textMuted, marginBottom: Spacing.lg }]}>
            Comparte hoteles, lugares o recomendaciones turísticas para que otros las visiten.
          </Text>
          <Field label="Nombre" value={name} onChangeText={setName} placeholder="Hotel Pacífico, mirador..." colors={colors} />
          <Text style={[Typography.labelLarge, { color: colors.text, marginBottom: 6 }]}>Tipo</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: category === cat ? colors.primary : colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[Typography.labelMedium, { color: category === cat ? '#FFF' : colors.text }]}>{cat}</Text>
              </Pressable>
            ))}
          </View>
          <Field label="Descripción" value={description} onChangeText={setDescription} placeholder="Qué ofrece, horarios, tips..." colors={colors} multiline />
          <Field label="Ubicación" value={location} onChangeText={setLocation} placeholder="Nuquí, Capurganá, centro..." colors={colors} />
          <PrimaryButton label={saving ? 'Publicando...' : 'Publicar lugar'} onPress={handleSubmit} disabled={saving} />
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.md },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
});
