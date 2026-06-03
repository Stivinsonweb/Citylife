import { UserType, ManagedUserType } from '@/types';

export const ROLE_LABELS: Record<UserType, string> = {
  superadmin: 'Superadministrador',
  admin: 'Administrador municipal',
  policia: 'Policía',
  bombero: 'Bombero',
  comerciante: 'Comerciante',
  ciudadano: 'Ciudadano',
  invitado: 'Invitado',
};

export const STAFF_ROLES: UserType[] = ['superadmin', 'admin', 'policia', 'bombero'];

export const PUBLIC_REGISTER_ROLES: UserType[] = ['ciudadano', 'comerciante'];

export const MANAGED_ROLES: ManagedUserType[] = ['admin', 'policia', 'bombero', 'comerciante', 'ciudadano'];

export const SUPERADMIN_SEED = {
  username: 'City',
  password: '1234567890',
  email: 'city@citylife.co',
} as const;
