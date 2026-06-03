import { Href } from 'expo-router';
import { User, UserType } from '@/types';
import { PANEL_ROUTES } from '@/constants/routes';
import { ROLE_LABELS, STAFF_ROLES } from '@/constants/roles';

export const getRoleLabel = (userType: UserType): string => ROLE_LABELS[userType] ?? userType;

export const isStaffRole = (userType?: UserType): boolean =>
  !!userType && STAFF_ROLES.includes(userType);

export const isGuestUser = (user?: User | null): boolean => user?.userType === 'invitado';

export const getHomeRoute = (user?: User | null): Href => {
  if (!user) return '/(auth)/login';

  switch (user.userType) {
    case 'superadmin':
      return PANEL_ROUTES.entidades as Href;
    case 'admin':
      return PANEL_ROUTES.operaciones as Href;
    case 'policia':
      return PANEL_ROUTES.seguridad as Href;
    case 'bombero':
      return PANEL_ROUTES.emergencias as Href;
    default:
      return '/(tabs)' as Href;
  }
};

export const getPanelRouteForRole = (userType: UserType): Href | null => {
  switch (userType) {
    case 'superadmin':
      return PANEL_ROUTES.entidades as Href;
    case 'admin':
      return PANEL_ROUTES.operaciones as Href;
    case 'policia':
      return PANEL_ROUTES.seguridad as Href;
    case 'bombero':
      return PANEL_ROUTES.emergencias as Href;
    default:
      return null;
  }
};

export const canManageEntities = (user?: User | null): boolean => user?.userType === 'superadmin';

export const canAccessPanel = (user?: User | null): boolean => isStaffRole(user?.userType);
