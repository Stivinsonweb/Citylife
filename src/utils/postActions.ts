import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { showAlert } from '@/utils/feedback';

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      return false;
    }
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

export async function copyPostText(content: string): Promise<void> {
  const copied = await writeClipboard(content);
  if (copied) {
    showAlert('Copiado', 'Texto copiado al portapapeles.');
    return;
  }
  showAlert('Copiado', content);
}

export async function sharePost(authorName: string, content: string): Promise<void> {
  const message = `${authorName} en CityLife:\n\n${content}`;

  if (Platform.OS === 'web') {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'CityLife', text: message });
        return;
      } catch {
        // cancelado o no disponible
      }
    }
    const copied = await writeClipboard(message);
    if (copied) {
      showAlert('Compartir', 'Contenido copiado al portapapeles. Pégalo donde quieras compartirlo.');
      return;
    }
    showAlert('Compartir', message);
    return;
  }

  try {
    const result = await Share.share({ message });
    if (result.action === Share.sharedAction) {
      return;
    }
  } catch {
    showAlert('Compartir', 'No se pudo compartir la publicación.');
  }
}
