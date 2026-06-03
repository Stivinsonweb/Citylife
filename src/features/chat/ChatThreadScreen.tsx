import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { Send } from 'lucide-react-native';
import { ScreenLayout } from '@/components/layouts/ScreenLayout';
import { ChatHeader } from '@/components/chat/ChatHeader';
import { MessageRequestBanner } from '@/components/chat/MessageRequestBanner';
import { useTheme } from '@/hooks';
import { useAuthStore } from '@/store';
import { Typography, BorderRadius, Spacing } from '@/theme';
import { ChatConversation, ChatMessage, FriendshipStatus } from '@/types';
import { chatService } from '@/services/chatService';
import { userProfileService, PublicUserProfile } from '@/services/userProfileService';
import { presenceService } from '@/services/presenceService';
import { friendsService } from '@/services/friendsService';
import { blockService } from '@/services/blockService';
import { userReportService } from '@/services/userReportService';

export const ChatThreadScreen: React.FC = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [conversation, setConversation] = useState<ChatConversation | null>(null);
  const [peerProfile, setPeerProfile] = useState<PublicUserProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [friendshipStatus, setFriendshipStatus] = useState<FriendshipStatus>('none');
  const [presence, setPresence] = useState<Awaited<ReturnType<typeof presenceService.getPresence>>>(null);
  const [input, setInput] = useState('');
  const [inputHint, setInputHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!id || !user) return;
    setLoading(true);
    const conv = await chatService.getConversation(id);
    if (!conv) {
      setLoading(false);
      return;
    }
    const [profile, msgs, friendship, peerPresence] = await Promise.all([
      userProfileService.getProfile(conv.peerUserId),
      chatService.getMessages(id, user.id),
      friendsService.getFriendshipStatus(user.id, conv.peerUserId),
      presenceService.getPresence(conv.peerUserId),
    ]);
    setConversation(conv);
    setPeerProfile(profile);
    setMessages(msgs);
    setFriendshipStatus(friendship);
    setPresence(peerPresence);

    const permission = await chatService.canSendMessage(conv, user.id);
    setInputHint(permission.allowed ? null : permission.reason ?? null);
    setLoading(false);
  }, [id, user]);

  useEffect(() => {
    reload();
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      void presenceService.touchLastSeen(user.id);
      return () => {
        void presenceService.markOffline(user.id);
      };
    }, [user]),
  );

  const send = async () => {
    if (!input.trim() || !id || !user) return;
    const result = await chatService.sendMessage(id, input.trim(), user.id);
    if (result.error) {
      Alert.alert('Chat', result.error);
      setInputHint(result.error);
      return;
    }
    if (result.message) {
      setMessages((prev) => [...prev, result.message!]);
      setInput('');
      await reload();
    }
  };

  const handleAcceptRequest = async () => {
    if (!id) return;
    await chatService.acceptMessageRequest(id);
    await reload();
  };

  const handleFriendAction = async () => {
    if (!user || !conversation) return;
    if (friendshipStatus === 'pending_in') {
      await friendsService.acceptFriendRequest(user.id, conversation.peerUserId);
      Alert.alert('Amigos', 'Solicitud de amistad aceptada.');
    } else {
      await friendsService.sendFriendRequest(user.id, conversation.peerUserId);
      Alert.alert('Amigos', 'Solicitud de amistad enviada.');
    }
    await reload();
  };

  const handleRemoveFriend = async () => {
    if (!user || !conversation) return;
    Alert.alert('Eliminar amigo', `¿Quitar a ${peerProfile?.name ?? 'este usuario'} de tus amigos?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await friendsService.removeFriend(user.id, conversation.peerUserId);
          await reload();
        },
      },
    ]);
  };

  const handleBlock = () => {
    if (!user || !conversation) return;
    Alert.alert('Bloquear', `¿Bloquear a ${peerProfile?.name ?? 'este usuario'}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Bloquear',
        style: 'destructive',
        onPress: async () => {
          await blockService.blockUser(user.id, conversation.peerUserId);
          Alert.alert('Chat', 'Usuario bloqueado.');
          router.back();
        },
      },
    ]);
  };

  const handleReport = () => {
    if (!user || !conversation) return;
    Alert.alert('Reportar usuario', '¿Enviar reporte a moderación de CityLife?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Reportar',
        style: 'destructive',
        onPress: async () => {
          await userReportService.reportUser(user.id, conversation.peerUserId, 'Reporte desde chat');
          Alert.alert('Gracias', 'Recibimos tu reporte.');
        },
      },
    ]);
  };

  if (!user) return null;

  if (loading || !conversation || !peerProfile) {
    return (
      <ScreenLayout edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Text style={[Typography.bodyMedium, { color: colors.textMuted }]}>Cargando chat…</Text>
        </View>
      </ScreenLayout>
    );
  }

  const isPending = conversation.messageRequestStatus === 'pending';
  const isIncomingRequest =
    isPending && conversation.messageRequestInitiatorId !== user.id && conversation.type === 'ciudadano-ciudadano';
  const isOutgoingRequest =
    isPending && conversation.messageRequestInitiatorId === user.id && conversation.type === 'ciudadano-ciudadano';

  return (
    <ScreenLayout edges={['top', 'bottom']}>
      <ChatHeader
        profile={peerProfile}
        conversation={conversation}
        presence={presence}
        friendshipStatus={friendshipStatus}
        onFriendAction={handleFriendAction}
        onBlock={handleBlock}
        onReport={handleReport}
        onRemoveFriend={handleRemoveFriend}
      />

      {isIncomingRequest ? (
        <MessageRequestBanner
          isIncoming
          peerName={peerProfile.name}
          onAccept={handleAcceptRequest}
        />
      ) : null}
      {isOutgoingRequest ? <MessageRequestBanner isIncoming={false} peerName={peerProfile.name} /> : null}

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isMe = item.senderId === user.id;
            return (
              <View
                style={[
                  styles.bubble,
                  isMe ? styles.me : styles.other,
                  {
                    backgroundColor: isMe ? colors.primary : colors.card,
                    borderColor: item.isMessageRequest ? colors.primary : 'transparent',
                    borderWidth: item.isMessageRequest ? 1 : 0,
                  },
                ]}
              >
                <Text style={[Typography.bodyMedium, { color: isMe ? '#FFF' : colors.text }]}>{item.text}</Text>
                <Text
                  style={[
                    Typography.labelMedium,
                    {
                      color: isMe ? 'rgba(255,255,255,0.7)' : colors.textMuted,
                      marginTop: 4,
                      alignSelf: 'flex-end',
                    },
                  ]}
                >
                  {item.timestamp}
                </Text>
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={[Typography.bodyMedium, { color: colors.textMuted, textAlign: 'center', marginTop: Spacing.xl }]}>
              {conversation.type === 'ciudadano-comerciante'
                ? 'Escribe al comercio. No necesitas ser amigo.'
                : friendshipStatus === 'friends'
                  ? 'Empieza la conversación con tu amigo.'
                  : 'Envía un mensaje. La otra persona puede responder aunque no sean amigos.'}
            </Text>
          }
        />

        {inputHint ? (
          <Text style={[Typography.labelMedium, { color: colors.emergency, marginHorizontal: Spacing.xl, marginBottom: Spacing.xs }]}>
            {inputHint}
          </Text>
        ) : null}

        <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Escribe un mensaje..."
            placeholderTextColor={colors.textMuted}
            style={[Typography.bodyMedium, { flex: 1, color: colors.text }]}
            editable={!inputHint}
            onSubmitEditing={send}
          />
          <Pressable
            onPress={send}
            disabled={Boolean(inputHint) || !input.trim()}
            style={[
              styles.sendBtn,
              {
                backgroundColor: colors.primary,
                opacity: inputHint || !input.trim() ? 0.5 : 1,
              },
            ]}
          >
            <Send size={18} color="#FFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: Spacing.xl, paddingBottom: Spacing.md, flexGrow: 1 },
  bubble: { maxWidth: '80%', padding: Spacing.md, borderRadius: BorderRadius.lg, marginBottom: Spacing.sm },
  me: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  other: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: Spacing.xl,
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
