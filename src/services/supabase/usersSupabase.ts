import { User } from '@/types';
import { requireSupabase, throwIfError } from '@/lib/supabaseHelpers';

interface DbUserRow {
  id: string;
  name: string;
  email: string;
  username: string | null;
  phone: string;
  avatar_url: string | null;
  city: string;
  member_since: string | null;
  user_type: User['userType'];
  badge: string | null;
  department: string | null;
  active: boolean;
}

function mapUser(row: DbUserRow): User {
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

export const usersSupabase = {
  async listUsers(): Promise<User[]> {
    const supabase = requireSupabase();
    const { data, error } = await supabase.from('users').select('*').eq('active', true);
    throwIfError(error, 'users');
    return ((data ?? []) as DbUserRow[]).map(mapUser);
  },

  async updateProfile(
    userId: string,
    patch: Partial<Pick<User, 'name' | 'phone' | 'city' | 'avatar'>>,
  ): Promise<User | null> {
    const dbPatch: Record<string, string | null> = {};
    if (patch.name != null) dbPatch.name = patch.name;
    if (patch.phone != null) dbPatch.phone = patch.phone;
    if (patch.city != null) dbPatch.city = patch.city;
    if (patch.avatar != null) dbPatch.avatar_url = patch.avatar;

    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('users')
      .update(dbPatch)
      .eq('id', userId)
      .select('*')
      .single();
    throwIfError(error, 'update profile');
    return data ? mapUser(data as DbUserRow) : null;
  },
};
