import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { UserCheck } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';

interface MessageRequestBannerProps {
  isIncoming: boolean;
  peerName: string;
  onAccept?: () => void;
}

export const MessageRequestBanner: React.FC<MessageRequestBannerProps> = ({
  isIncoming,
  peerName,
  onAccept,
}) => {
  const { colors } = useTheme();

  if (!isIncoming) {
    return (
      <View style={[styles.banner, { backgroundColor: 'rgba(0,87,255,0.1)', borderColor: colors.primary }]}>
        <Text style={[Typography.bodySmall, { color: colors.text }]}>
          Solicitud enviada. {peerName} puede responder aunque no sean amigos.
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.banner, { backgroundColor: 'rgba(255,179,0,0.12)', borderColor: colors.warning ?? '#FFB300' }]}>
      <Text style={[Typography.bodySmall, { color: colors.text, flex: 1 }]}>
        {peerName} te envió un mensaje. Puedes responder aunque no sean amigos.
      </Text>
      {onAccept ? (
        <Pressable onPress={onAccept} style={[styles.acceptBtn, { backgroundColor: colors.primary }]}>
          <UserCheck size={14} color="#FFF" />
          <Text style={[Typography.labelMedium, { color: '#FFF', marginLeft: 4 }]}>Permitir chat</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
});
