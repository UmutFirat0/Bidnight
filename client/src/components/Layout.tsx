import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

export default function Layout() {
  const { user, logout, theme, palette, chooseTheme } = useAuth();
  const dark = palette === 0;
  const nav = useNavigate();
  return (
    <>
      <header className="nav">
        <div className="nav-inner">
          <NavLink to="/" className="brand">🔨 Bidnight</NavLink>
          <nav className="nav-links" aria-label="Ana menü">
            <NavLink to="/oyun/kur"><span className="ico">🎮</span>Oyna</NavLink>
            <NavLink to="/kesif"><span className="ico">📖</span>Keşif</NavLink>
            <NavLink to="/liderlik"><span className="ico">🏆</span>Liderlik</NavLink>
            {user && <NavLink to="/gecmis"><span className="ico">🕘</span>Geçmiş</NavLink>}
            <NavLink to="/nasil-oynanir"><span className="ico">❓</span>Nasıl?</NavLink>
            <NavLink to="/temalar"><span className="ico">🎨</span>Tema</NavLink>
            {user?.role === 'admin' && <NavLink to="/admin"><span className="ico">🛡️</span>Yönetim</NavLink>}
          </nav>
          <div className="row">
            <button className="btn small ghost" onClick={() => chooseTheme(theme, dark ? 1 : 0)} aria-label={dark ? 'Açık moda geç' : 'Koyu moda geç'} title={dark ? 'Açık moda geç' : 'Koyu moda geç'}>{dark ? '☀️' : '🌙'}</button>
            {user ? (
              <>
                <span className="badge">{user.role === 'admin' ? '🛡️' : '👤'} {user.username}</span>
                <button className="btn small ghost" onClick={() => { logout(); nav('/'); }}>Çıkış</button>
              </>
            ) : (
              <NavLink to="/giris" className="btn small primary">Giriş / Kayıt</NavLink>
            )}
          </div>
        </div>
      </header>
      <main className="container"><Outlet /></main>
      <footer className="footer">
        MBP 221 Final Projesi · Bidnight · Umut Fırat (20242425021) · Oyun ve karakter adları ilgili hak sahiplerine aittir, örnek veri olarak kullanılmıştır.
      </footer>
    </>
  );
}
