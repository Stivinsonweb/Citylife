import { UserPresence } from '@/types';
import { formatColombianMessageTime } from '@/utils/colombianTime';

export function formatPresenceLabel(presence: UserPresence | null | undefined): string {
  if (!presence) return 'Desconectado';
  if (presence.isOnline) return 'En línea';

  const last = new Date(presence.lastSeenAt);
  if (Number.isNaN(last.getTime())) return 'Desconectado';

  const diffMs = Date.now() - last.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return 'Desconectado · hace un momento';
  if (diffMin < 60) return `Desconectado · hace ${diffMin} min`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `Desconectado · hace ${diffHours} h`;
  }

  const time = formatColombianMessageTime(last);
  const date = last.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  return `Desconectado · ${date} ${time}`;
}
