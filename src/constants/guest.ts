import { User } from '@/types';
import { GUEST_AVATAR_URI } from '@/constants/avatars';

export const AUTH_GUEST_TOKEN = 'guest-token';

export const GUEST_USER: User = {
  id: 'guest-session',
  name: 'Invitado',
  username: 'invitado',
  email: 'invitado@citylife.local',
  phone: '',
  city: 'Tu ciudad',
  memberSince: new Date().getFullYear().toString(),
  userType: 'invitado',
  avatar: GUEST_AVATAR_URI,
  active: true,
};
