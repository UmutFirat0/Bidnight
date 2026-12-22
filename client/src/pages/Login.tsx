import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { ErrorBox } from '../components/ui.tsx';

export default function Login() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState<'giris' | 'kayit'>('giris');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await (mode === 'giris' ? login : register)(username, password);
      nav('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel" style={{ maxWidth: 440, margin: '2rem auto' }}>
      <h1>{mode === 'giris' ? 'Giriş Yap' : 'Kayıt Ol'}</h1>
      <p className="muted">Hesapla oynarsan maç geçmişin, Keşif Defterin ve liderlik sıran kaydedilir. İstersen hesapsız (misafir) da oynayabilirsin.</p>
      <form className="stack" onSubmit={submit}>
        <label className="field">Kullanıcı adı
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} maxLength={20} />
        </label>
        <label className="field">Şifre
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'giris' ? 'current-password' : 'new-password'} required minLength={6} />
        </label>
        {error && <ErrorBox message={error} />}
        <button className="btn primary big" disabled={busy}>{mode === 'giris' ? 'Giriş Yap' : 'Hesap Oluştur'}</button>
      </form>
      <p className="small muted" style={{ marginTop: '1rem' }}>
        {mode === 'giris' ? 'Hesabın yok mu? ' : 'Zaten hesabın var mı? '}
        <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === 'giris' ? 'kayit' : 'giris'); setError(''); }}>
          {mode === 'giris' ? 'Kayıt ol' : 'Giriş yap'}
        </a>
      </p>
      {mode === 'kayit' && <p className="small muted">İpucu: siteye ilk kayıt olan kullanıcı otomatik olarak yönetici olur.</p>}
    </div>
  );
}
