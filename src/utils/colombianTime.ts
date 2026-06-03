export const COLOMBIA_TZ = 'America/Bogota';

/** Hora colombiana en formato 12 h (ej. 3:45 p. m.). */
export function formatColombianClock(date = new Date(), withSeconds = true): string {
  return new Intl.DateTimeFormat('es-CO', {
    hour: 'numeric',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
    hour12: true,
    timeZone: COLOMBIA_TZ,
  }).format(date);
}

/** Hora corta para mensajes (sin segundos). */
export function formatColombianMessageTime(date = new Date()): string {
  return formatColombianClock(date, false);
}

function colombianDateKey(date: Date): string {
  return date.toLocaleDateString('es-CO', { timeZone: COLOMBIA_TZ });
}

/** Marca de tiempo relativa o hora para publicaciones del feed. */
export function formatColombianPostTimestamp(date = new Date()): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  if (diffMs < 60_000) return 'Ahora';

  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 60) return `Hace ${diffMin} min`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24 && colombianDateKey(date) === colombianDateKey(now)) {
    return formatColombianMessageTime(date);
  }

  if (diffHours < 48 && colombianDateKey(date) !== colombianDateKey(now)) {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (colombianDateKey(date) === colombianDateKey(yesterday)) return 'Ayer';
  }

  return date.toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    timeZone: COLOMBIA_TZ,
  });
}

/** Muestra la hora/fecha de un post usando createdAt si existe. */
export function formatPostDisplayTimestamp(post: { timestamp: string; createdAt?: string }): string {
  if (post.createdAt) {
    const parsed = new Date(post.createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return formatColombianPostTimestamp(parsed);
    }
  }
  return post.timestamp;
}

export function nowColombiaIso(): string {
  return new Date().toISOString();
}
