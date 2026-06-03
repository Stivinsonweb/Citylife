import { STORAGE_KEYS } from '@/constants';
import { SUPERADMIN_SEED } from '@/constants/roles';
import { CreateEntityPayload, ManagedUserType, PublicUserType, User } from '@/types';
import { storageService } from '@/services/storageService';
import { supabaseAuthService } from '@/services/supabaseAuthService';
import { supabaseEnabled } from '@/lib/supabaseHelpers';
import { usersSupabase } from '@/services/supabase/usersSupabase';

interface RegisteredAccount extends User {
  password: string;
}

export interface RegisterAccountData {
  name: string;
  email: string;
  username?: string;
  phone: string;
  city: string;
  password: string;
  userType: PublicUserType;
  avatar?: string;
}

const SUPERADMIN_ACCOUNT: RegisteredAccount = {
  id: 'superadmin-1',
  name: 'City Life Admin',
  username: SUPERADMIN_SEED.username,
  email: 'city@citylife.co',
  phone: '3000000000',
  city: 'Quibdó',
  memberSince: '2024',
  userType: 'superadmin',
  password: SUPERADMIN_SEED.password,
  active: true,
};

let registrySeeded = false;

export const authService = {
  resetRegistryCache(): void {
    registrySeeded = false;
  },

  async ensureSeed(): Promise<void> {
    if (registrySeeded) return;
    const registry = await storageService.getItem<RegisteredAccount[]>(STORAGE_KEYS.USERS_REGISTRY);
    if (!registry?.length) {
      await storageService.setItem(STORAGE_KEYS.USERS_REGISTRY, [SUPERADMIN_ACCOUNT]);
    } else {
      const hasSuperadmin = registry.some((a) => a.userType === 'superadmin');
      if (!hasSuperadmin) {
        await storageService.setItem(STORAGE_KEYS.USERS_REGISTRY, [SUPERADMIN_ACCOUNT, ...registry]);
      }
    }
    registrySeeded = true;
  },

  async getRegistry(): Promise<RegisteredAccount[]> {
    if (supabaseEnabled()) {
      try {
        const users = await usersSupabase.listUsers();
        return users.map((u) => ({ ...u, password: '' }));
      } catch (error) {
        console.warn('[CityLife] Registry Supabase, usando local:', error);
      }
    }
    await this.ensureSeed();
    return (await storageService.getItem<RegisteredAccount[]>(STORAGE_KEYS.USERS_REGISTRY)) ?? [];
  },

  async saveRegistry(accounts: RegisteredAccount[]): Promise<void> {
    await storageService.setItem(STORAGE_KEYS.USERS_REGISTRY, accounts);
  },

  async findByEmail(email: string): Promise<RegisteredAccount | null> {
    const normalized = email.trim().toLowerCase();
    const registry = await this.getRegistry();
    return registry.find((a) => a.email.toLowerCase() === normalized) ?? null;
  },

  async findByIdentifier(identifier: string): Promise<RegisteredAccount | null> {
    const normalized = identifier.trim().toLowerCase();
    const registry = await this.getRegistry();
    return (
      registry.find(
        (a) =>
          a.email.toLowerCase() === normalized ||
          a.username?.toLowerCase() === normalized,
      ) ?? null
    );
  },

  async registerAccount(data: RegisterAccountData): Promise<User> {
    if (supabaseAuthService.isEnabled()) {
      const remote = await supabaseAuthService.signUp(data);
      if (remote) return remote;
    }

    const normalizedEmail = data.email.trim().toLowerCase();
    const existing = await this.findByEmail(normalizedEmail);
    if (existing) {
      throw new Error('Este correo ya está registrado.');
    }

    if (data.username?.trim()) {
      const normalizedUsername = data.username.trim().toLowerCase();
      const usernameTaken = (await this.getRegistry()).some(
        (a) => a.username?.toLowerCase() === normalizedUsername,
      );
      if (usernameTaken) {
        throw new Error('Este nombre de usuario ya está en uso.');
      }
    }

    const user: RegisteredAccount = {
      id: Date.now().toString(),
      name: data.name.trim(),
      email: normalizedEmail,
      username: data.username?.trim().toLowerCase() || undefined,
      phone: data.phone.trim(),
      city: data.city.trim(),
      memberSince: new Date().getFullYear().toString(),
      userType: data.userType,
      password: data.password,
      avatar: data.avatar,
      active: true,
    };

    const registry = await this.getRegistry();
    registry.push(user);
    await this.saveRegistry(registry);
    const { password: _, ...publicUser } = user;
    return publicUser;
  },

  async createEntity(data: CreateEntityPayload): Promise<User> {
    const normalizedEmail = data.email.trim().toLowerCase();
    const existing = await this.findByEmail(normalizedEmail);
    if (existing) {
      throw new Error('Este correo ya está registrado.');
    }

    if (data.username) {
      const usernameTaken = (await this.getRegistry()).some(
        (a) => a.username?.toLowerCase() === data.username!.trim().toLowerCase(),
      );
      if (usernameTaken) {
        throw new Error('Este usuario ya está en uso.');
      }
    }

    const user: RegisteredAccount = {
      id: `entity-${Date.now()}`,
      name: data.name.trim(),
      email: normalizedEmail,
      username: data.username?.trim() || undefined,
      phone: data.phone.trim(),
      city: data.city.trim(),
      memberSince: new Date().getFullYear().toString(),
      userType: data.userType,
      badge: data.badge?.trim() || undefined,
      department: data.department?.trim() || undefined,
      password: data.password,
      avatar: data.avatar,
      active: true,
    };

    const registry = await this.getRegistry();
    registry.push(user);
    await this.saveRegistry(registry);
    const { password: _, ...publicUser } = user;
    return publicUser;
  },

  async listManagedUsers(): Promise<User[]> {
    if (supabaseEnabled()) {
      try {
        const users = await usersSupabase.listUsers();
        return users.filter((u) => u.userType !== 'superadmin');
      } catch (error) {
        console.warn('[CityLife] listManagedUsers Supabase, usando local:', error);
      }
    }
    const registry = await this.getRegistry();
    return registry
      .filter((a) => a.userType !== 'superadmin')
      .map(({ password: _, ...user }) => user);
  },

  async setUserActive(userId: string, active: boolean): Promise<void> {
    const registry = await this.getRegistry();
    const updated = registry.map((a) => (a.id === userId ? { ...a, active } : a));
    await this.saveRegistry(updated);
  },

  async updateUserProfile(
    userId: string,
    data: Partial<Pick<User, 'name' | 'phone' | 'city' | 'avatar'>>,
  ): Promise<User | null> {
    if (supabaseAuthService.isEnabled()) {
      const remote = await supabaseAuthService.updateProfile(userId, data);
      if (remote) return remote;
    }

    const registry = await this.getRegistry();
    let updatedUser: User | null = null;
    const updated = registry.map((a) => {
      if (a.id !== userId) return a;
      const { password: _, ...rest } = a;
      const merged = { ...a, ...data };
      updatedUser = { ...rest, ...data };
      return merged;
    });
    await this.saveRegistry(updated);
    return updatedUser;
  },

  async validateLogin(identifier: string, password: string): Promise<User | null> {
    if (supabaseAuthService.isEnabled()) {
      const remote = await supabaseAuthService.signIn(identifier, password);
      if (remote) return remote;
    }

    const account = await this.findByIdentifier(identifier);
    if (!account || account.password !== password) return null;
    if (account.active === false) return null;
    const { password: _, ...user } = account;
    return user;
  },

  async updatePassword(identifier: string, newPassword: string): Promise<void> {
    if (supabaseAuthService.isEnabled()) {
      const ok = await supabaseAuthService.updatePassword(newPassword);
      if (ok) return;
    }

    const account = await this.findByIdentifier(identifier);
    if (!account) return;
    const normalized = account.email.toLowerCase();
    const registry = await this.getRegistry();
    const updated = registry.map((a) =>
      a.email.toLowerCase() === normalized ? { ...a, password: newPassword } : a,
    );
    await this.saveRegistry(updated);
  },

  getCreatableRoles(): ManagedUserType[] {
    return ['admin', 'policia', 'bombero', 'comerciante', 'ciudadano'];
  },
};
