import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Send, Sparkles } from 'lucide-react-native';
import { ModuleScreen } from '@/components/layouts/ModuleScreen';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { CITYAI_SUGGESTIONS, getCityAIResponse, type CityAIMessage } from '@/data/modulesData';

export const CityAIScreen: React.FC = () => {
  const { colors, shadows } = useTheme();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<CityAIMessage[]>([
    { id: '0', role: 'assistant', text: getCityAIResponse('') },
  ]);

  const sendMessage = (text: string) => {
    if (!text.trim()) return;
    const userMsg: CityAIMessage = { id: Date.now().toString(), role: 'user', text: text.trim() };
    const assistantMsg: CityAIMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      text: getCityAIResponse(text),
    };
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
  };

  return (
    <ModuleScreen title="CityAI" subtitle="Asistente inteligente offline del Chocó">
      <LinearGradient
        colors={['rgba(124,58,237,0.15)', 'transparent']}
        style={styles.aiBanner}
      >
        <Sparkles size={24} color="#7C3AED" />
        <Text style={[Typography.bodyMedium, { color: colors.textSecondary, marginLeft: Spacing.sm, flex: 1 }]}>
          Respuestas basadas en datos locales de CityLife
        </Text>
      </LinearGradient>

      <ScrollView style={styles.chat} contentContainerStyle={styles.chatContent}>
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[
              styles.bubble,
              msg.role === 'user' ? styles.userBubble : styles.aiBubble,
              { backgroundColor: msg.role === 'user' ? colors.primary : colors.card },
              msg.role === 'assistant' ? shadows.sm : undefined,
            ]}
          >
            <Text style={[Typography.bodyMedium, { color: msg.role === 'user' ? '#FFF' : colors.text }]}>
              {msg.text}
            </Text>
          </View>
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestions}>
        {CITYAI_SUGGESTIONS.map((s) => (
          <Pressable
            key={s}
            onPress={() => sendMessage(s)}
            style={[styles.chip, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Text style={[Typography.labelMedium, { color: colors.textSecondary }]}>{s}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Pregunta sobre el Chocó..."
          placeholderTextColor={colors.textMuted}
          style={[Typography.bodyMedium, { flex: 1, color: colors.text }]}
          onSubmitEditing={() => sendMessage(input)}
        />
        <Pressable onPress={() => sendMessage(input)} style={styles.sendBtn}>
          <Send size={20} color={colors.primary} />
        </Pressable>
      </View>
    </ModuleScreen>
  );
};

const styles = StyleSheet.create({
  aiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  chat: { maxHeight: 340, marginHorizontal: Spacing.xl },
  chatContent: { gap: Spacing.sm, paddingBottom: Spacing.md },
  bubble: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    maxWidth: '85%',
  },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  aiBubble: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  suggestions: { paddingHorizontal: Spacing.xl, gap: Spacing.sm, marginVertical: Spacing.md },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.xl,
  },
  sendBtn: { padding: Spacing.sm },
});
