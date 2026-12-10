import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const memoryFallback = new Map<string, string>();

/**
 * Android, iOS və Web üçün vahid qalıcı yaddaş qatı.
 * Hər hansı mühit xətasında tətbiqi çökdürmədən yaddaş ehtiyatına düşür.
 */
export const appStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web' && typeof globalThis.localStorage !== 'undefined') {
        return globalThis.localStorage.getItem(key);
      }
      return await AsyncStorage.getItem(key);
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    memoryFallback.set(key, value);
    try {
      if (Platform.OS === 'web' && typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(key, value);
        return;
      }
      await AsyncStorage.setItem(key, value);
    } catch {
      // memoryFallback already updated
    }
  },

  async removeItem(key: string): Promise<void> {
    memoryFallback.delete(key);
    try {
      if (Platform.OS === 'web' && typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.removeItem(key);
        return;
      }
      await AsyncStorage.removeItem(key);
    } catch {
      // memoryFallback already updated
    }
  },
};
