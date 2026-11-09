import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const webStorage = () =>
  Platform.OS === 'web' && typeof localStorage !== 'undefined' ? localStorage : null;

export async function getStoredItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') return webStorage()?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key);
}

export async function setStoredItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    const storage = webStorage();
    if (!storage) throw new Error('Browser storage is unavailable');
    storage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function removeStoredItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    webStorage()?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
