import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants';
import { storageService } from '@/services/storageService';
import { authService } from '@/services/authService';

const MOCK_RECOVERY_CODE = '847291';
const CODE_TTL_MS = 1000 * 60 * 15;

interface RecoveryEntry {
  email: string;
  code: string;
  expiresAt: number;
}

export const recoveryService = {
  async requestCode(email: string): Promise<{ success: boolean; message: string; demoCode?: string }> {
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return { success: false, message: 'Ingresa un correo válido.' };
    }

    const entry: RecoveryEntry = {
      email: normalized,
      code: MOCK_RECOVERY_CODE,
      expiresAt: Date.now() + CODE_TTL_MS,
    };

    const all = (await storageService.getItem<RecoveryEntry[]>(STORAGE_KEYS.RECOVERY_CODES)) ?? [];
    const filtered = all.filter((e) => e.email !== normalized);
    filtered.push(entry);
    await storageService.setItem(STORAGE_KEYS.RECOVERY_CODES, filtered);

    return {
      success: true,
      message: `Enviamos un código de verificación a ${normalized}. Revisa tu bandeja de entrada.`,
      demoCode: MOCK_RECOVERY_CODE,
    };
  },

  async resetPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<{ success: boolean; message: string }> {
    const normalized = email.trim().toLowerCase();
    if (newPassword.length < 6) {
      return { success: false, message: 'La nueva contraseña debe tener al menos 6 caracteres.' };
    }

    const all = (await storageService.getItem<RecoveryEntry[]>(STORAGE_KEYS.RECOVERY_CODES)) ?? [];
    const entry = all.find((e) => e.email === normalized);

    if (!entry) {
      return { success: false, message: 'No hay solicitud activa para este correo. Solicita un nuevo código.' };
    }
    if (Date.now() > entry.expiresAt) {
      return { success: false, message: 'El código expiró. Solicita uno nuevo.' };
    }
    if (entry.code !== code.trim()) {
      return { success: false, message: 'Código incorrecto. Verifica e intenta de nuevo.' };
    }

    await AsyncStorage.setItem(`@citylife/recovered_${normalized}`, newPassword);
    await authService.updatePassword(normalized, newPassword);
    const remaining = all.filter((e) => e.email !== normalized);
    await storageService.setItem(STORAGE_KEYS.RECOVERY_CODES, remaining);

    return {
      success: true,
      message: 'Contraseña actualizada. Ya puedes iniciar sesión con tu nueva clave.',
    };
  },
};
