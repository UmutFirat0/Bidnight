// Kök yerleşim: sağlayıcılar ve ekran yığını.
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../context/Auth';
import { GameProvider } from '../context/Game';

function Navigator() {
  const { colors, palette } = useAuth();
  return (
    <>
      <StatusBar style={palette === 0 ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerStyle: { backgroundColor: colors.surface }, headerTintColor: colors.text, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auction" options={{ title: 'Açık Artırma', headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="result/[id]" options={{ title: 'Maç Sonucu', headerBackVisible: false }} />
        <Stack.Screen name="login" options={{ title: 'Giriş / Kayıt' }} />
        <Stack.Screen name="history" options={{ title: 'Geçmişim' }} />
        <Stack.Screen name="howto" options={{ title: 'Nasıl Oynanır?' }} />
        <Stack.Screen name="themes" options={{ title: 'Temalar' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <GameProvider>
          <Navigator />
        </GameProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
