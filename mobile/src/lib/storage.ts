// Cihaza kalıcı kayıt: oturum belirteci ve seçilen tema.
import AsyncStorage from '@react-native-async-storage/async-storage';

export const KEYS = { token: 'bidnight_token', theme: 'bidnight_theme' } as const;

export async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
export const writeJson = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
export const readText = (key: string) => AsyncStorage.getItem(key).catch(() => null);
export const writeText = (key: string, value: string | null) =>
  (value === null ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, value)).catch(() => {});
