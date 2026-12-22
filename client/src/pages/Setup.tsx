import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useGame } from '../context/GameContext.tsx';
import { PERSONALITIES, type Personality } from '../game/bot.ts';
import type { Category, CriterionKey } from '../types.ts';
import { Spinner, ErrorBox } from '../components/ui.tsx';

export default function Setup() {
  const { user } = useAuth();
  const { setup, setSetup } = useGame();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [cats, setCats] = useState<Category[] | null>(null);
  const [error, setError] = useState('');

  const [deckId, setDeckId] = useState<number | null>(Number(params.get('koleksiyon')) || setup?.deckId || null);
  const [mode, setMode] = useState<'bot' | 'duo'>(setup?.mode ?? 'bot');
  const [criterion, setCriterion] = useState<CriterionKey>(setup?.criterionKey ?? 'karma');
  const [blind, setBlind] = useState(setup?.blind ?? false);
  const [swap, setSwap] = useState(setup?.swapLimit ?? 1);
  const [name1, setName1] = useState(setup?.name1 ?? '');
  const [name2, setName2] = useState(setup?.name2 ?? '');
  const [personality, setPersonality] = useState<Personality>(setup?.personality ?? 'dengeli');

  useEffect(() => {
    api.catalog().then((r) => {
      setCats(r.categories);
      setDeckId((cur) => cur ?? r.categories[0]?.decks[0]?.id ?? null);
    }).catch((e) => setError(e.message));
  }, []);

  const deck = cats?.flatMap((c) => c.decks).find((d) => d.id === deckId);
  const [catPick, setCatPick] = useState<number | null>(null);
  const activeCat = cats?.find((c) => c.id === (catPick ?? cats.find((x) => x.decks.some((d) => d.id === deckId))?.id)) ?? cats?.[0];
  const p1 = user ? user.username : name1.trim();
  const p2 = mode === 'bot' ? `Bot (${PERSONALITIES[personality].label})` : name2.trim();
  const valid = !!deck && p1.length >= 2 && p2.length >= 2 && p1 !== p2;

  function start() {
    if (!deck) return;
    setSetup({ deckId: deck.id, mode, criterionKey: criterion, blind, swapLimit: swap, name1: p1, name2: p2, personality });
    nav('/oyun');
  }

  if (error) return <ErrorBox message={error} />;
  if (!cats) return <Spinner />;

  return (
    <div className="stack">
      <h1>Maç Kur</h1>

      <section className="panel stack">
        <h2>1. Alan ve koleksiyon seç</h2>
        <div className="seg" role="group" aria-label="Alan">
          {cats.map((c) => (
            <button key={c.id} className={activeCat?.id === c.id ? 'on' : ''} onClick={() => setCatPick(c.id)}>{c.emoji} {c.name}</button>
          ))}
        </div>
        {activeCat && (
          <>
            <p className="muted small" style={{ margin: 0 }}>{activeCat.description}</p>
            <div className="grid auto">
              {activeCat.decks.map((d) => (
                <button key={d.id} className={`opt ${d.id === deckId ? 'on' : ''}`} onClick={() => { setDeckId(d.id); setCriterion('karma'); }} aria-pressed={d.id === deckId}>
                  <b>{d.emoji} {d.name}</b>
                  <span className="muted small">{d.cardCount} kart · {d.relationCount} gizli kural</span>
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="panel stack">
        <h2>2. Rakip</h2>
        <div className="seg" role="group" aria-label="Oyun modu">
          <button className={mode === 'bot' ? 'on' : ''} onClick={() => setMode('bot')}>🤖 Botla oyna</button>
          <button className={mode === 'duo' ? 'on' : ''} onClick={() => setMode('duo')}>👥 Aynı cihazda 2 kişi</button>
        </div>
        <div className="grid cols-2">
          <label className="field">1. Oyuncu {user && <span className="badge good">hesabın</span>}
            {user ? <input type="text" value={user.username} disabled /> : <input type="text" placeholder="Takma adın" value={name1} onChange={(e) => setName1(e.target.value)} maxLength={20} />}
          </label>
          {mode === 'duo' ? (
            <label className="field">2. Oyuncu (misafir)
              <input type="text" placeholder="Rakibin takma adı" value={name2} onChange={(e) => setName2(e.target.value)} maxLength={20} />
            </label>
          ) : (
            <label className="field">Bot kişiliği
              <select value={personality} onChange={(e) => setPersonality(e.target.value as Personality)}>
                {Object.entries(PERSONALITIES).map(([k, v]) => <option key={k} value={k}>{v.label}: {v.description}</option>)}
              </select>
            </label>
          )}
        </div>
        {!user && <p className="small muted">Misafir olarak oynuyorsun: maç kaydedilir ama geçmişin ve Keşif Defterin tutulmaz. Hesapla oynamak için giriş yap.</p>}
        {p1 && p1 === p2 && <ErrorBox message="İki oyuncunun adı farklı olmalı." />}
      </section>

      <section className="panel stack">
        <h2>3. Değerlendirme ölçütü</h2>
        <div className="grid cols-3">
          {deck && ([['c1', deck.criteria[0]?.name], ['c2', deck.criteria[1]?.name], ['karma', 'Karma (ikisinin ortalaması)']] as [CriterionKey, string][]).map(([k, label]) => (
            <button key={k} className={`opt ${criterion === k ? 'on' : ''}`} onClick={() => setCriterion(k)} aria-pressed={criterion === k}>
              <b>{label}</b>
              <span className="muted small">{k === 'karma' ? 'Dengeli kadro kazandırır.' : 'Kartlar bu ölçüte göre puanlanır.'}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel stack">
        <h2>4. Ek ayarlar</h2>
        <div className="row">
          <label className="row" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={blind} onChange={(e) => setBlind(e.target.checked)} />
            <span><b>Kör mod</b> <span className="muted small">— kart puanları gizlenir</span></span>
          </label>
        </div>
        <div className="row">
          <b>Kaybedenin takas hakkı:</b>
          <div className="seg" role="group" aria-label="Takas hakkı">
            {[0, 1, 2].map((n) => <button key={n} className={swap === n ? 'on' : ''} onClick={() => setSwap(n)}>{n === 0 ? 'Yok' : `${n} kart`}</button>)}
          </div>
        </div>
        <p className="small muted">Maç bitince kaybeden, kazananın kadrosundan bedavaya kart alıp karşılığında kendi kartını verebilir; puanlar yeniden hesaplanır.</p>
      </section>

      <div className="row">
        <button className="btn primary big" disabled={!valid} onClick={start}>🔨 Açık Artırmayı Başlat</button>
        {!valid && <span className="muted small">{p1.length < 2 ? 'Bir takma ad yaz.' : p2.length < 2 ? 'Rakibin adını yaz.' : ''}</span>}
      </div>
    </div>
  );
}
