// Alt sekme çubuğu: Ana sayfa, Oyna, Keşif, Liderlik, Profil.
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useAuth } from '../../context/Auth';

const icon = (emoji: string) => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

export default function TabsLayout() {
  const { colors } = useAuth();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa', tabBarIcon: icon('🏠') }} />
      <Tabs.Screen name="play" options={{ title: 'Oyna', tabBarIcon: icon('🔨') }} />
      <Tabs.Screen name="discoveries" options={{ title: 'Keşif', tabBarIcon: icon('📖') }} />
      <Tabs.Screen name="leaderboard" options={{ title: 'Liderlik', tabBarIcon: icon('🏆') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon('👤') }} />
    </Tabs>
  );
}
