import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router, Href } from 'expo-router';
import { LogIn, UserPlus } from 'lucide-react-native';
import { useTheme } from '@/hooks';
import { Typography, BorderRadius, Spacing } from '@/theme';

interface GuestBannerProps {
  compact?: boolean;
}

export const GuestBanner: React.FC<GuestBannerProps> = ({ compact = false }) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.banner, { backgroundColor: `${colors.primary}14`, borderColor: `${colors.primary}40` }, compact && styles.compact]}>
      <Text style={[Typography.titleMedium, { color: colors.text }]}>
        Modo invitado
      </Text>
      <Text style={[Typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}>
        Puedes explorar el feed y la ciudad. Para publicar, chatear o guardar cambios, inicia sesión.
      </Text>
      <View style={styles.actions}>
        <Pressable
          style={[styles.btn, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/(auth)/login' as Href)}
        >
          <LogIn size={16} color="#FFF" />
          <Text style={[Typography.labelLarge, { color: '#FFF', marginLeft: 6 }]}>Iniciar sesión</Text>
        </Pressable>
        <Pressable
          style={[styles.btnOutline, { borderColor: colors.primary }]}
          onPress={() => router.push('/(auth)/register' as Href)}
        >
          <UserPlus size={16} color={colors.primary} />
          <Text style={[Typography.labelLarge, { color: colors.primary, marginLeft: 6 }]}>Registrarse</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  compact: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  btnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
  },
});
