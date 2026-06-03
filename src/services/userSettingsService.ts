import { STORAGE_KEYS } from '@/constants';
import { storageService } from '@/services/storageService';

export interface SecuritySettings {
  shareLocation: boolean;
  biometric: boolean;
  urbanAlerts: boolean;
  profileVisible: boolean;
}

export interface AppSettings {
  pushEnabled: boolean;
  offlineMode: boolean;
}

export interface PaymentSettings {
  defaultMethodId: string;
}

const DEFAULT_SECURITY: SecuritySettings = {
  shareLocation: true,
  biometric: false,
  urbanAlerts: true,
  profileVisible: true,
};

const DEFAULT_APP: AppSettings = {
  pushEnabled: true,
  offlineMode: true,
};

const DEFAULT_PAYMENT: PaymentSettings = {
  defaultMethodId: '1',
};

export const userSettingsService = {
  async getSecurity(): Promise<SecuritySettings> {
    return (await storageService.getItem<SecuritySettings>(`${STORAGE_KEYS.USER_SETTINGS}/security`)) ?? DEFAULT_SECURITY;
  },

  async saveSecurity(settings: SecuritySettings): Promise<void> {
    await storageService.setItem(`${STORAGE_KEYS.USER_SETTINGS}/security`, settings);
  },

  async getApp(): Promise<AppSettings> {
    return (await storageService.getItem<AppSettings>(`${STORAGE_KEYS.USER_SETTINGS}/app`)) ?? DEFAULT_APP;
  },

  async saveApp(settings: AppSettings): Promise<void> {
    await storageService.setItem(`${STORAGE_KEYS.USER_SETTINGS}/app`, settings);
  },

  async getPayment(): Promise<PaymentSettings> {
    return (await storageService.getItem<PaymentSettings>(`${STORAGE_KEYS.USER_SETTINGS}/payment`)) ?? DEFAULT_PAYMENT;
  },

  async savePayment(settings: PaymentSettings): Promise<void> {
    await storageService.setItem(`${STORAGE_KEYS.USER_SETTINGS}/payment`, settings);
  },
};
