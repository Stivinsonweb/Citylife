import { CitizenPost, User } from '@/types';
import { authService } from '@/services/authService';
import { postsService } from '@/services/postsService';

export interface PublicUserProfile {
  id: string;
  name: string;
  avatar?: string;
  city: string;
  memberSince?: string;
  userType?: User['userType'];
  bio?: string;
  username?: string;
  email?: string;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

async function buildPeopleIndex(): Promise<PublicUserProfile[]> {
  const byId = new Map<string, PublicUserProfile>();

  const add = (profile: PublicUserProfile) => {
    if (profile.userType === 'invitado') return;
    byId.set(profile.id, { ...byId.get(profile.id), ...profile });
  };

  const registry = await authService.getRegistry();
  registry.forEach(({ password: _, ...user }) => {
    add({
      id: user.id,
      name: user.name,
      avatar: user.avatar,
      city: user.city,
      memberSince: user.memberSince,
      userType: user.userType,
      username: user.username,
      email: user.email,
      bio: `Miembro desde ${user.memberSince} · ${user.city}`,
    });
  });

  const allPosts = await postsService.getAll();
  for (const post of allPosts) {
    add({
      id: post.authorId,
      name: post.authorName,
      avatar: post.authorAvatar,
      city: post.authorCity,
      bio: `Ciudadano en ${post.authorCity}`,
      userType: 'ciudadano',
    });
  }

  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export const userProfileService = {
  async getProfile(userId: string): Promise<PublicUserProfile | null> {
    const people = await buildPeopleIndex();
    return people.find((p) => p.id === userId) ?? null;
  },

  async getUserPosts(userId: string): Promise<CitizenPost[]> {
    return postsService.getByAuthor(userId);
  },

  async searchPeople(query: string, excludeUserId?: string): Promise<PublicUserProfile[]> {
    const trimmed = query.trim();
    if (trimmed.length < 1) return [];

    const people = await buildPeopleIndex();
    const terms = normalize(trimmed).split(/\s+/).filter(Boolean);

    return people
      .filter((p) => p.id !== excludeUserId)
      .filter((p) => {
        const haystack = normalize(
          `${p.name} ${p.username ?? ''} ${p.email ?? ''} ${p.city} ${p.bio ?? ''} ${p.userType ?? ''}`,
        );
        return terms.every((term) => haystack.includes(term));
      })
      .slice(0, 20);
  },
};
