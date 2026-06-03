import { getSupabase } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/config/env';
import { SUPERADMIN_SEED } from '@/constants/roles';
import { RegisterAccountData, User, UserType } from '@/types';

interface DbUserRow {
  id: string;
  name: string;
  email: string;
  username: string | null;
  phone: string;
  avatar_url: string | null;
  city: string;
  member_since: string | null;
  user_type: UserType;
  badge: string | null;
  department: string | null;
  active: boolean;
}

function mapDbUser(row: DbUserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    username: row.username ?? undefined,
    phone: row.phone,
    avatar: row.avatar_url ?? undefined,
    city: row.city,
    memberSince: row.member_since ?? new Date().getFullYear().toString(),
    userType: row.user_type,
    badge: row.badge ?? undefined,
    department: row.department ?? undefined,
    active: row.active,
  };
}

async function resolveEmail(identifier: string): Promise<string | null> {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();

  const supabase = getSupabase();
  if (!supabase) return null;

  const { data } = await supabase
    .from('users')
    .select('email')
    .eq('username', trimmed.toLowerCase())
    .maybeSingle();

  return data?.email?.toLowerCase() ?? null;
}

async function fetchProfileByAuthId(authId: string): Promise<User | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('users')
    .select(
      'id, name, email, username, phone, avatar_url, city, member_since, user_type, badge, department, active',
    )
    .eq('auth_id', authId)
    .maybeSingle();

  if (error || !data) {
    const { data: byId } = await supabase
      .from('users')
      .select(
        'id, name, email, username, phone, avatar_url, city, member_since, user_type, badge, department, active',
      )
      .eq('id', authId)
      .maybeSingle();
    if (!byId) return null;
    return mapDbUser(byId as DbUserRow);
  }

  return mapDbUser(data as DbUserRow);
}

async function upsertProfileFromAuth(
  authId: string,
  email: string,
  meta: Record<string, unknown>,
): Promise<User | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  const row = {
    id: authId,
    auth_id: authId,
    name: (meta.name as string) ?? email.split('@')[0],
    email: email.toLowerCase(),
    username: (meta.username as string) ?? null,
    phone: (meta.phone as string) ?? '',
    avatar_url: (meta.avatar as string) ?? null,
    city: (meta.city as string) ?? 'Quibdó',
    member_since: new Date().getFullYear().toString(),
    user_type: (meta.user_type as UserType) ?? 'ciudadano',
    password_hash: 'supabase-auth',
    active: true,
  };

  const { data, error } = await supabase
    .from('users')
    .upsert(row, { onConflict: 'email' })
    .select(
      'id, name, email, username, phone, avatar_url, city, member_since, user_type, badge, department, active',
    )
    .single();

  if (error || !data) return null;
  return mapDbUser(data as DbUserRow);
}

export const supabaseAuthService = {
  isEnabled: () => isSupabaseConfigured(),

  async getSessionToken(): Promise<string | null> {
    const supabase = getSupabase();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  },

  async getSessionUser(): Promise<User | null> {
    const supabase = getSupabase();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    if (!data.session?.user) return null;
    const profile = await fetchProfileByAuthId(data.session.user.id);
    if (profile) return profile;
    return upsertProfileFromAuth(
      data.session.user.id,
      data.session.user.email ?? '',
      data.session.user.user_metadata ?? {},
    );
  },

  async signIn(identifier: string, password: string): Promise<User | null> {
    const supabase = getSupabase();
    if (!supabase) return null;

    let email = await resolveEmail(identifier);
    if (!email && identifier.trim().toLowerCase() === SUPERADMIN_SEED.username.toLowerCase()) {
      email = SUPERADMIN_SEED.email;
    }
    if (!email) return null;

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) return null;

    const profile = await fetchProfileByAuthId(data.user.id);
    if (profile?.active === false) {
      await supabase.auth.signOut();
      return null;
    }
    if (profile) return profile;

    return upsertProfileFromAuth(data.user.id, email, data.user.user_metadata ?? {});
  },

  async signUp(data: RegisterAccountData): Promise<User | null> {
    const supabase = getSupabase();
    if (!supabase) return null;

    const email = data.email.trim().toLowerCase();
    const { data: authData, error } = await supabase.auth.signUp({
      email,
      password: data.password,
      options: {
        data: {
          name: data.name.trim(),
          username: data.username?.trim().toLowerCase(),
          phone: data.phone.trim(),
          city: data.city.trim(),
          user_type: data.userType,
          avatar: data.avatar,
        },
      },
    });

    if (error || !authData.user) return null;

    const profile = await upsertProfileFromAuth(authData.user.id, email, {
      name: data.name.trim(),
      username: data.username?.trim().toLowerCase(),
      phone: data.phone.trim(),
      city: data.city.trim(),
      user_type: data.userType,
      avatar: data.avatar,
    });

    return profile;
  },

  async signOut(): Promise<void> {
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.auth.signOut();
  },

  async updatePassword(newPassword: string): Promise<boolean> {
    const supabase = getSupabase();
    if (!supabase) return false;
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return !error;
  },

  async updateProfile(
    userId: string,
    patch: Partial<Pick<User, 'name' | 'phone' | 'city' | 'avatar'>>,
  ): Promise<User | null> {
    const supabase = getSupabase();
    if (!supabase) return null;

    const dbPatch: Record<string, string | null> = {};
    if (patch.name != null) dbPatch.name = patch.name;
    if (patch.phone != null) dbPatch.phone = patch.phone;
    if (patch.city != null) dbPatch.city = patch.city;
    if (patch.avatar != null) dbPatch.avatar_url = patch.avatar;

    const { data, error } = await supabase
      .from('users')
      .update(dbPatch)
      .eq('id', userId)
      .select(
        'id, name, email, username, phone, avatar_url, city, member_since, user_type, badge, department, active',
      )
      .single();

    if (error || !data) return null;
    return mapDbUser(data as DbUserRow);
  },
};
