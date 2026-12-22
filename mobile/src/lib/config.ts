// API sunucusunun adresi. Sırayla: EXPO_PUBLIC_API_URL, Metro'nun bilgisayar IP'si (gerçek telefon/emülatör), Android emülatörü için 10.0.2.2.
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const API_PORT = 3001;

/** Denenecek API adresleri (sırayla). İlk çalışan hatırlanır. */
function resolveBases(): string[] {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return [fromEnv.replace(/\/$/, '')];
  const list: string[] = [];
  // Expo, Metro'ya bağlanılan bilgisayar adresini verir (ör. 192.168.1.20:8081); API aynı bilgisayarda çalışır.
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host && /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) list.push(`http://${host}:${API_PORT}`);
  if (Platform.OS === 'android') list.push(`http://10.0.2.2:${API_PORT}`); // Android emülatöründe bilgisayarın adresi
  list.push(`http://localhost:${API_PORT}`);
  return list;
}

export const API_BASES = resolveBases();
