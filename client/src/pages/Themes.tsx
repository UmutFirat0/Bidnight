import { useAuth } from '../context/AuthContext.tsx';
import { MODE_LABELS, THEMES } from '../themes/themes.ts';

export default function Themes() {
  const { theme, palette, chooseTheme, user } = useAuth();
  return (
    <div className="stack">
      <div>
        <h1>🎨 Tema Seç</h1>
        <p className="muted">Bir tema seç ve koyu ya da açık modu belirle; arayüz anında değişir. {user ? 'Seçimin hesabına kaydedilir.' : 'Giriş yaparsan seçimin hesabına kaydedilir.'}</p>
      </div>
      {THEMES.map((t) => (
        <section key={t.key} className={`panel stack ${t.key === theme ? 'glow' : ''}`}>
          <div className="row between">
            <div>
              <h2 style={{ margin: 0 }}>{t.name} {t.key === theme && <span className="badge accent">Seçili</span>}</h2>
              <span className="muted">{t.tagline}</span>
            </div>
          </div>
          <div className="palette-row" role="group" aria-label={`${t.name} modları`}>
            {t.palettes.map((p, i) => (
              <button key={p.name} className={`swatch ${t.key === theme && palette === i ? 'on' : ''}`} onClick={() => chooseTheme(t.key, i)} aria-pressed={t.key === theme && palette === i}>
                <span className="dots">
                  {[p.bg, p.surface, p.primary, p.accent].map((c) => <i key={c} style={{ background: c }} />)}
                </span>
                <span>{i === 0 ? '🌙' : '☀️'} {MODE_LABELS[i]} <span className="muted small">· {p.name}</span></span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <p className="small muted">Yeni tema eklemek için <code>themes.ts</code> dosyasına bir kayıt eklemek yeterli. Her tema koyu ve açık olmak üzere iki paletten oluşur.</p>
    </div>
  );
}
