// Giriş / kayıt ekranı.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput } from 'react-native';
import { useAuth } from '../context/Auth';
import { Btn, ErrorBox, Screen, T } from '../components/ui';

export default function Login() {
  const { login, register, colors } = useAuth();
  const [mode, setMode] = useState<'giris' | 'kayit'>('giris');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError('');
    if (username.trim().length < 3) return setError('Kullanıcı adı en az 3 karakter olmalı.');
    if (password.length < 6) return setError('Şifre en az 6 karakter olmalı.');
    setBusy(true);
    try {
      await (mode === 'giris' ? login : register)(username.trim(), password);
      router.replace('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const input = { backgroundColor: colors.surface2, borderColor: colors.border, borderWidth: 1, borderRadius: 10, padding: 12, color: colors.text, fontSize: 16 } as const;

  return (
    <Screen>
      <T v="title">{mode === 'giris' ? 'Giriş Yap' : 'Kayıt Ol'}</T>
      <T v="muted">Hesapla oynarsan maç geçmişin, Keşif Defterin ve liderlik sıran kaydedilir. İstersen hesapsız (misafir) da oynayabilirsin.</T>
      <T bold>Kullanıcı adı</T>
      <TextInput testID="username" style={input} value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} maxLength={20} placeholder="kullanıcı adı" placeholderTextColor={colors.muted} />
      <T bold>Şifre</T>
      <TextInput testID="password" style={input} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" placeholder="en az 6 karakter" placeholderTextColor={colors.muted} onSubmitEditing={submit} />
      {error ? <ErrorBox message={error} /> : null}
      <Btn testID="submit" kind="primary" label={mode === 'giris' ? 'Giriş Yap' : 'Hesap Oluştur'} onPress={submit} disabled={busy} />
      <Pressable onPress={() => { setMode(mode === 'giris' ? 'kayit' : 'giris'); setError(''); }}>
        <T v="muted" style={{ color: colors.primary }}>{mode === 'giris' ? 'Hesabın yok mu? Kayıt ol' : 'Zaten hesabın var mı? Giriş yap'}</T>
      </Pressable>
    </Screen>
  );
}
