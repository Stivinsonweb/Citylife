import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/constants';
import { UserReportRecord } from '@/types';

async function readAll(): Promise<UserReportRecord[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.USER_REPORTS);
  return raw ? (JSON.parse(raw) as UserReportRecord[]) : [];
}

export const userReportService = {
  async reportUser(reporterId: string, reportedId: string, reason?: string): Promise<void> {
    if (reporterId === reportedId) return;
    const records = await readAll();
    records.push({
      id: `${reporterId}-${reportedId}-${Date.now()}`,
      reporterId,
      reportedId,
      reason,
      createdAt: new Date().toISOString(),
    });
    await AsyncStorage.setItem(STORAGE_KEYS.USER_REPORTS, JSON.stringify(records));
  },
};
