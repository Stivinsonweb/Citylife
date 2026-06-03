import { Platform } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';

const MAX_EDGE = 1280;
const JPEG_QUALITY = 0.72;
const MAX_DATA_URI_CHARS = 48_000;

function isRemoteUrl(uri: string): boolean {
  return /^https?:\/\//i.test(uri);
}

async function compressUri(uri: string): Promise<string> {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: MAX_EDGE } }],
    { compress: JPEG_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
  );
  return result.uri;
}

async function shrinkUntilSmallEnough(uri: string): Promise<string> {
  let current = uri;
  let quality = JPEG_QUALITY;

  for (let attempt = 0; attempt < 4; attempt++) {
    if (!current.startsWith('data:') || current.length <= MAX_DATA_URI_CHARS) {
      return current;
    }
    quality = Math.max(0.35, quality - 0.12);
    const result = await ImageManipulator.manipulateAsync(
      current.startsWith('data:') ? current : uri,
      [{ resize: { width: Math.max(640, MAX_EDGE - attempt * 200) } }],
      { compress: quality, format: ImageManipulator.SaveFormat.JPEG, base64: true },
    );
    if (result.base64) {
      current = `data:image/jpeg;base64,${result.base64}`;
    } else {
      current = result.uri;
    }
  }

  if (current.startsWith('data:') && current.length > MAX_DATA_URI_CHARS) {
    throw new Error(
      'La imagen supera el tamaño máximo permitido. Usa una foto del Chocó, recorta la imagen o elige otra más pequeña.',
    );
  }
  return current;
}

export const postImageService = {
  async preparePreview(uri: string): Promise<string> {
    if (isRemoteUrl(uri)) return uri;
    const compressed = await compressUri(uri);
    return shrinkUntilSmallEnough(compressed);
  },

  async prepareForPost(imageUri: string | undefined, _userId: string): Promise<string | undefined> {
    if (!imageUri?.trim()) return undefined;
    const trimmed = imageUri.trim();
    if (isRemoteUrl(trimmed)) return trimmed;

    const compressed = await compressUri(trimmed);
    if (Platform.OS === 'web') {
      return shrinkUntilSmallEnough(compressed);
    }
    return shrinkUntilSmallEnough(compressed);
  },
};
