import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type { Category, DiscoveryDeck, MatchSummary } from '../types.ts';
import { Spinner, ErrorBox } from '../components/ui.tsx';

export default function Home() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [cats, setCats] = useState<Category[] | null>(null);
  const [disc, setDisc] = useState<DiscoveryDeck[] | null>(null);
  const [recent, setRecent] = useState<MatchSummary[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.catalog().then((r) => setCats(r.categories)).catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!user) { setDisc(null); setRecent([]); return; }
    api.discoveries().then((r) => setDisc(r.decks)).catch(() => {});
    api.myMatches().then((r) => setRecent(r.matches.slice(0, 4))).catch(() => {});
  }, [user]);

  const totalFound = disc?.reduce((s, d) => s + d.found, 0) ?? 0;
  const total = disc?.reduce((s, d) => s + d.total, 0) ?? 0;
  const latest = disc?.flatMap((d) => d.items.filter((i) => i.discovered).map((i) => ({ ...i, deck: d.emoji }))).sort((a, b) => (b.discoveredAt ?? '').localeCompare(a.discoveredAt ?? '')).slice(0, 5) ?? [];

  return (
    <div className="stack" style={{ gap: '1.8rem' }}>
      <section className="hero">
        <div>
          <span className="badge accent">20 TL · 5 kart · 10 tur</span>
          <h1 style={{ marginTop: '0.7rem' }}>Rakibinle kapış, kadronu açık artırmada kur!</h1>
          <p className="lead">Her tur bir kart açılır. Fiyatı yükselt ya da "Alsın" de. Bütçen sadece 20 TL: doğru kartı doğru fiyata almak her şey. Kadrodaki uyum ve uyumsuzluklar puanını değiştirir.</p>
          <div className="row">
            <Link to="/oyun/kur" className="btn primary big">🔨 Oyuna Başla</Link>
            <Link to="/nasil-oynanir" className="btn big">Nasıl oynanır?</Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden>
          <div className="coin-row"><span className="float">🃏</span><span className="float">🔨</span><span className="float">🪙</span></div>
        </div>
      </section>

      <section className="stack">
        <h2 style={{ margin: 0 }}>Alanlar ve koleksiyonlar</h2>
        {error && <ErrorBox message={error} />}
        {!cats && !error && <Spinner />}
        {cats?.map((c) => (
          <div key={c.id} className="stack" style={{ gap: '0.7rem' }}>
            <div className="row between">
              <h3 style={{ margin: 0 }}>{c.emoji} {c.name} <span className="muted small">· {c.description}</span></h3>
              <span className="badge">{c.decks.length} koleksiyon</span>
            </div>
            <div className="grid cols-4">
              {c.decks.map((d) => (
                <button key={d.id} className="panel deck-tile" onClick={() => nav(`/oyun/kur?koleksiyon=${d.id}`)}>
                  <span className="emoji">{d.emoji}</span>
                  <h3 style={{ margin: 0 }}>{d.name}</h3>
                  <span className="muted small">{d.description}</span>
                  <span className="row"><span className="badge">{d.cardCount} kart</span><span className="badge accent">{d.relationCount} gizli kural</span></span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <div className="row between">
          <h2 style={{ margin: 0 }}>📖 Keşif Defteri</h2>
          <Link to="/kesif" className="btn small">Tümünü gör</Link>
        </div>
        {!user ? (
          <p className="muted">Kadrondaki gizli uyum ve uyumsuzlukları keşfettikçe burada açılır. <Link to="/giris">Giriş yap</Link> ve keşfetmeye başla.</p>
        ) : (
          <>
            <p className="muted">Keşfedilen kural: <b>{totalFound} / {total}</b></p>
            <div className="progress" aria-label="Keşif ilerlemesi"><span style={{ width: `${total ? (totalFound / total) * 100 : 0}%` }} /></div>
            <div className="grid auto" style={{ marginTop: '1rem' }}>
              {latest.map((i) => (
                <div key={i.id} className="panel flat disc">
                  <span className={`badge ${i.type === 'synergy' ? 'good' : 'bad'}`}>{i.type === 'synergy' ? `✨ Uyum +${i.bonus}` : `💥 Uyumsuzluk −${i.bonus}`}</span>
                  <b>{i.deck} {i.title}</b>
                  <span className="muted small">{i.reason}</span>
                </div>
              ))}
              {Array.from({ length: Math.max(0, 5 - latest.length) }, (_, k) => (
                <div key={`l${k}`} className="panel flat disc locked"><span className="q">???</span><span className="small">Henüz keşfedilmedi</span></div>
              ))}
            </div>
          </>
        )}
      </section>

      {user && recent.length > 0 && (
        <section>
          <h2>Son maçların</h2>
          <div className="grid cols-2">
            {recent.map((m) => (
              <Link key={m.id} to={`/sonuc/${m.id}`} className="panel flat" style={{ color: 'inherit' }}>
                <div className="row between"><b>{m.deckEmoji} {m.deckName}</b><span className="badge">{m.mode === 'bot' ? '🤖 Bot' : '👥 2 Kişi'}</span></div>
                <div className="muted">{m.name1} {m.score1} – {m.score2} {m.name2}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
