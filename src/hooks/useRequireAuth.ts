import { Platform, Alert } from 'react-native';
import { router, Href } from 'expo-router';
import { useAuthStore } from '@/store';
import { isGuestUser } from '@/utils/roles';
import { confirmAction } from '@/utils/feedback';

export const useRequireAuth = () => {
  const user = useAuthStore((s) => s.user);
  const isGuest = isGuestUser(user);

  const requireAuth = (actionLabel = 'realizar esta acción'): boolean => {
    if (!isGuest) return true;

    if (Platform.OS === 'web') {
      const goLogin = window.confirm(
        `Debes iniciar sesión\n\nPara ${actionLabel} necesitas iniciar sesión en CityLife.\n\n¿Ir a iniciar sesión?`,
      );
      if (goLogin) router.push('/(auth)/login' as Href);
      return false;
    }

    Alert.alert(
      'Debes iniciar sesión',
      `Para ${actionLabel} necesitas iniciar sesión en CityLife.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Registrarse', onPress: () => router.push('/(auth)/register' as Href) },
        { text: 'Iniciar sesión', onPress: () => router.push('/(auth)/login' as Href) },
      ],
    );
    return false;
  };

  return { isGuest, requireAuth };
};
