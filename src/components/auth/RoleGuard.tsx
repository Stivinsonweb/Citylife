import React, { useEffect, useMemo } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { router, Href } from 'expo-router';
import { useAuthStore } from '@/store';
import { canAccessPanel, getPanelRouteForRole } from '@/utils/roles';
import { useTheme } from '@/hooks';

interface RoleGuardProps {
  allowed: readonly string[];
  children: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowed, children }) => {
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);

  const redirectTo = useMemo((): Href | null => {
    if (!user || !canAccessPanel(user)) return '/(auth)/login';
    if (!allowed.includes(user.userType)) {
      return (getPanelRouteForRole(user.userType) ?? '/(tabs)') as Href;
    }
    return null;
  }, [allowed, user]);

  const isAllowed = user && canAccessPanel(user) && allowed.includes(user.userType);

  useEffect(() => {
    if (redirectTo) {
      router.replace(redirectTo);
    }
  }, [redirectTo]);

  if (!isAllowed) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <>{children}</>;
};

interface AccessDeniedProps {
  message?: string;
}

export const AccessDenied: React.FC<AccessDeniedProps> = ({
  message = 'No tienes permiso para ver esta sección.',
}) => {
  return null;
};

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
