export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'] as const;

export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export function summarizeReactions(reactions?: Record<string, string>): string {
  if (!reactions) return '';
  const counts = new Map<string, number>();
  Object.values(reactions).forEach((emoji) => {
    counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
  });
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([emoji, count]) => (count > 1 ? `${emoji} ${count}` : emoji))
    .join('  ');
}
