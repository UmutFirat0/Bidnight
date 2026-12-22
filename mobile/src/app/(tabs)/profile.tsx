// Profil: hesap durumu, tema ve diğer sayfalara bağlantılar.
import { router } from 'expo-router';
import { Badge, Btn, Panel, Screen, T } from '../../components/ui';
import { useAuth } from '../../context/Auth';
import { currentBase } from '../../lib/api';
import { findTheme } from '../../theme/themes';

export default function Profile() {
  const { user, logout, theme, palette } = useAuth();
  return (
    <Screen>
      <T v="title">👤 Profil</T>
      <Panel>
        {user ? (
          <>
            <T v="h2">{user.username}</T>
            <Badge tone={user.role === 'admin' ? 'accent' : 'default'} label={user.role === 'admin' ? 'Yönetici' : 'Oyuncu'} />
            <T v="muted">Maçların, Keşif Defterin ve tema seçimin hesabına kaydedilir.</T>
            <Btn label="Geçmişim" onPress={() => router.push('/history')} />
            <Btn kind="danger" label="Çıkış yap" onPress={logout} />
          </>
        ) : (
          <>
            <T v="h2">Misafir olarak oynuyorsun</T>
            <T v="muted">Giriş yaparsan geçmişin, Keşif Defterin ve liderlik sıran kaydedilir.</T>
            <Btn kind="primary" label="Giriş yap / Kayıt ol" onPress={() => router.push('/login')} />
          </>
        )}
      </Panel>
      <Panel>
        <T v="h2">🎨 Görünüm</T>
        <T v="muted">{findTheme(theme).name} · {palette === 0 ? 'Koyu mod' : 'Açık mod'}</T>
        <Btn label="Tema değiştir" onPress={() => router.push('/themes')} />
      </Panel>
      <Btn label="❓ Nasıl oynanır?" onPress={() => router.push('/howto')} />
      <T v="small">API sunucusu: {currentBase()}</T>
    </Screen>
  );
}
