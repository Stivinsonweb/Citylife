import { create } from 'zustand';
import { ColorScheme } from '@/theme';
import { User, MerchantStore, PublicUserType } from '@/types';
import { AppNotification } from '@/data/notificationsData';
import { authService } from '@/services/authService';
import { supabaseAuthService } from '@/services/supabaseAuthService';
import { storageService } from '@/services/storageService';
import { merchantService } from '@/services/merchantService';
import { notificationService } from '@/services/notificationService';
import { AUTH_GUEST_TOKEN, GUEST_USER } from '@/constants/guest';
import { DEFAULT_AVATAR_URI } from '@/constants/avatars';
import { STORAGE_KEYS } from '@/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface RegisterData {
  name: string;
  email: string;
  username?: string;
  phone: string;
  city: string;
  password: string;
  userType: PublicUserType;
  avatar?: string;
  storeName?: string;
  storeAddress?: string;
}

interface AuthState {
  user: User | null;
  merchantStore: MerchantStore | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<boolean>;
  register: (data: RegisterData) => Promise<boolean>;
  continueAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  updateProfile: (data: Partial<Pick<User, 'phone' | 'city' | 'avatar'>>) => Promise<void>;
  saveMerchantStore: (store: Omit<MerchantStore, 'userId'>) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  merchantStore: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (identifier, password) => {
    const user = await authService.validateLogin(identifier, password);
    if (!user) return false;

    await storageService.saveUser(user);
    const token =
      (await supabaseAuthService.getSessionToken()) ?? 'mock-token';
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    const store = user.userType === 'comerciante' ? await merchantService.getStore(user.id) : null;
    set({ user, merchantStore: store, isAuthenticated: true });
    return true;
  },

  register: async (data) => {
    try {
      const user = await authService.registerAccount({
        name: data.name,
        email: data.email,
        username: data.username,
        phone: data.phone,
        city: data.city,
        password: data.password,
        userType: data.userType,
        avatar: data.avatar ?? DEFAULT_AVATAR_URI,
      });
      await storageService.saveUser(user);
      const token =
        (await supabaseAuthService.getSessionToken()) ?? 'mock-token';
      await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);

      if (data.userType === 'comerciante' && data.storeName) {
        const store: MerchantStore = {
          userId: user.id,
          storeName: data.storeName,
          description: 'Emprendimiento local',
          address: data.storeAddress ?? user.city,
          latitude: 5.6944,
          longitude: -76.6581,
          products: [],
        };
        await merchantService.saveStore(store);
        set({ user, merchantStore: store, isAuthenticated: true });
        return true;
      }

      set({ user, merchantStore: null, isAuthenticated: true });
      return true;
    } catch (e) {
      throw e instanceof Error ? e : new Error('No se pudo completar el registro.');
    }
  },

  continueAsGuest: async () => {
    const guest = { ...GUEST_USER };
    await storageService.saveUser(guest);
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, AUTH_GUEST_TOKEN);
    set({ user: guest, merchantStore: null, isAuthenticated: true });
  },

  saveMerchantStore: async (storeData) => {
    const user = get().user;
    if (!user) return;
    const store: MerchantStore = { ...storeData, userId: user.id };
    await merchantService.saveStore(store);
    set({ merchantStore: store });
  },

  updateProfile: async (data) => {
    const user = get().user;
    if (!user || user.userType === 'invitado') return;
    const updated = await authService.updateUserProfile(user.id, data);
    const next = updated ?? { ...user, ...data };
    await storageService.saveUser(next);
    set({ user: next });
  },

  logout: async () => {
    await supabaseAuthService.signOut();
    await storageService.clearAuth();
    set({ user: null, merchantStore: null, isAuthenticated: false });
  },

  hydrate: async () => {
    await authService.ensureSeed();

    if (supabaseAuthService.isEnabled()) {
      const remoteUser = await supabaseAuthService.getSessionUser();
      if (remoteUser) {
        await storageService.saveUser(remoteUser);
        const token = (await supabaseAuthService.getSessionToken()) ?? 'supabase';
        await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
        const store =
          remoteUser.userType === 'comerciante'
            ? await merchantService.getStore(remoteUser.id)
            : null;
        set({
          user: remoteUser,
          merchantStore: store,
          isAuthenticated: true,
          isLoading: false,
        });
        return;
      }
    }

    const token = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    const user = await storageService.getUser();

    if (token === AUTH_GUEST_TOKEN && user?.userType === 'invitado') {
      set({
        user,
        merchantStore: null,
        isAuthenticated: true,
        isLoading: false,
      });
      return;
    }

    const normalizedUser = user
      ? { ...user, userType: user.userType ?? 'ciudadano' }
      : null;
    const store =
      normalizedUser?.userType === 'comerciante'
        ? await merchantService.getStore(normalizedUser.id)
        : null;
    set({
      user: token && normalizedUser ? normalizedUser : null,
      merchantStore: store,
      isAuthenticated: !!token && !!normalizedUser,
      isLoading: false,
    });
  },
}));

interface ThemeState {
  colorScheme: ColorScheme;
  toggleTheme: () => void;
  setTheme: (scheme: ColorScheme) => void;
  hydrate: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  colorScheme: 'dark',

  toggleTheme: () => {
    const next = get().colorScheme === 'dark' ? 'light' : 'dark';
    AsyncStorage.setItem(STORAGE_KEYS.THEME, next);
    set({ colorScheme: next });
  },

  setTheme: (scheme) => {
    AsyncStorage.setItem(STORAGE_KEYS.THEME, scheme);
    set({ colorScheme: scheme });
  },

  hydrate: async () => {
    const saved = await AsyncStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'light' || saved === 'dark') {
      set({ colorScheme: saved });
    }
  },
}));

interface AppState {
  isRefreshing: boolean;
  onboardingComplete: boolean;
  setRefreshing: (value: boolean) => void;
  completeOnboarding: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  isRefreshing: false,
  onboardingComplete: false,
  setRefreshing: (value) => set({ isRefreshing: value }),
  completeOnboarding: () => set({ onboardingComplete: true }),
}));

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
  hydrate: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  unreadCount: 0,

  hydrate: async () => {
    const userId = useAuthStore.getState().user?.id ?? null;
    const notifications = await notificationService.getAll(userId);
    set({
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
    });
  },

  markAsRead: async (id) => {
    const userId = useAuthStore.getState().user?.id ?? null;
    const notifications = await notificationService.markAsRead(id, userId);
    set({ notifications, unreadCount: notifications.filter((n) => !n.read).length });
  },

  markAllRead: async () => {
    const userId = useAuthStore.getState().user?.id ?? null;
    const notifications = await notificationService.markAllRead(userId);
    set({ notifications, unreadCount: 0 });
  },

  deleteNotification: async (id) => {
    const userId = useAuthStore.getState().user?.id ?? null;
    const notifications = await notificationService.deleteNotification(id, userId);
    set({ notifications, unreadCount: notifications.filter((n) => !n.read).length });
  },
}));
