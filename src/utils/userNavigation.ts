import { router, Href } from 'expo-router';

export function openUserProfile(userId: string): void {
  if (!userId) return;
  router.push(`/(modules)/usuario/${userId}` as Href);
}
