import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type { Breakdown, Match, MatchPlayer } from '../types.ts';
import { MiniCard } from '../components/CardView.tsx';
import { Confetti, ErrorBox, Spinner, pts } from '../components/ui.tsx';

interface Item { key: string; label: string; sub?: string; points: number; kind: 'card' | 'synergy' | 'conflict' | 'balance' | 'leftover'; relationId?: number }

/** Puan dökümünü adım adım gösterilecek satırlara çevirir. */
function toItems(b: Breakdown, balanceLabel: string): Item[] {
  const cards: Item[] = b.cards.map((c) => ({
    key: `c${c.cardId}`, kind: 'card', points: Math.round((c.base + c.bargain) * 10) / 10,
    label: `${c.emoji} ${c.name}`,
    sub: `Kart ${c.base} · kelepir ${pts(c.bargain)} (${c.paid} TL ödendi, adil fiyat ${c.fair} TL)`,
  }));
  const fx: Item[] = b.effects.map((e) => ({ key: `e${e.relationId}`, kind: e.type, points: e.points, label: e.title, sub: e.reason, relationId: e.relationId }));
  return [
    ...cards, ...fx,
    { key: 'bal', kind: 'balance', points: b.balance.points, label: '🎯 Çeşitlilik', sub: `${b.balance.distinct} farklı ${balanceLabel}` },
    { key: 'left', kind: 'leftover', points: b.leftover.points, label: '💰 Artan bütçe', sub: `${b.leftover.left} TL kaldı` },
  ];
}

export default function Result() {
  const { id } = useParams();
  const { state } = useLocation() as { state: { newDiscoveries?: number[] } | null };
  const nav = useNavigate();
  const { user } = useAuth();
  const [match, setMatch] = useState<Match | null>(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const [take, setTake] = useState<number | null>(null);
  const [give, setGive] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const fresh = useMemo(() => new Set(state?.newDiscoveries ?? []), [state]);

  useEffect(() => {
    api.match(Number(id)).then((r) => setMatch(r.match)).catch((e) => setError(e.message));
  }, [id]);

  const items = useMemo(
    () => (match ? match.players.map((p) => toItems(p.breakdown, match.deck.groupLabel.toLocaleLowerCase('tr'))) : []),
    [match],
  );
  const total = Math.max(0, ...items.map((i) => i.length));

  useEffect(() => {
    if (!match || step > total) return;
    const t = setTimeout(() => setStep((s) => s + 1), 520);
    return () => clearTimeout(t);
  }, [match, step, total]);

  if (error) return <ErrorBox message={error} />;
  if (!match) return <Spinner />;

  const done = step > total;
  const [p1, p2] = match.players;
  const winner = match.winnerSeat ? match.players.find((p) => p.seat === match.winnerSeat)! : null;
  const loser = match.winnerSeat ? match.players.find((p) => p.seat !== match.winnerSeat)! : null;
  const humanWon = winner && !winner.isBot && (match.mode === 'duo' || winner.seat === 1);
  const canSwap = done && !!winner && !!loser && !loser.isBot && match.swapsUsed < match.swapLimit;
  const rematch = match.swapsUsed > 0 && p1.rematchBreakdown && p2.rematchBreakdown;
  const critName = match.criterionKey === 'karma' ? 'Karma' : match.criterionKey === 'c1' ? match.deck.criteria[0].name : match.deck.criteria[1].name;

  async function doSwap() {
    if (take === null || give === null) return;
    setBusy(true);
    try {
      const r = await api.swap(match!.id, take, give);
      setMatch(r.match);
      setTake(null);
      setGive(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      {done && humanWon && <Confetti />}
      <div className="row between">
        <div>
          <h1 style={{ marginBottom: '0.2rem' }}>Maç Sonucu</h1>
          <span className="muted">{match.deck.emoji} {match.deck.name} · Ölçüt: {critName}{match.blind ? ' · Kör mod' : ''}</span>
        </div>
        <div className="row">
          <button className="btn" onClick={() => setStep(total + 1)} disabled={done}>⏩ Animasyonu atla</button>
          <button className="btn primary" onClick={() => nav('/oyun/kur')}>🔁 Yeni maç</button>
        </div>
      </div>

      <div className="result-grid">
        {match.players.map((p, idx) => (
          <PlayerResult key={p.seat} p={p} items={items[idx]} step={step} winner={done && match.winnerSeat === p.seat} fresh={fresh} match={match} />
        ))}
      </div>

      {done && (
        <div className="panel glow">
          <div className="winner-banner">
            {winner ? `🏆 Kazanan: ${winner.name}! (${winner.score} – ${loser!.score})` : `🤝 Berabere! (${p1.score} – ${p2.score})`}
          </div>
          {!user && <p className="center muted small" style={{ marginTop: '0.8rem' }}>Misafir olarak oynadın. <Link to="/giris">Giriş yapınca</Link> Keşif Defterin ve geçmişin kaydedilir.</p>}
          {fresh.size > 0 && <p className="center" style={{ marginTop: '0.6rem' }}><span className="badge accent">📖 {fresh.size} yeni kural keşfettin!</span> <Link to="/kesif">Keşif Defteri'ne bak</Link></p>}
        </div>
      )}

      {canSwap && winner && loser && (
        <section className="panel stack">
          <h2>🔄 Takas zamanı: {loser.name}</h2>
          <p className="muted">Kaybeden olarak kazananın kadrosundan bedavaya bir kart alıp, karşılığında kendi kartlarından birini verebilirsin. Kalan hak: <b>{match.swapLimit - match.swapsUsed}</b></p>
          <div className="result-grid">
            <div className="stack" style={{ gap: '0.4rem' }}>
              <b>Alacağın kart ({winner.name})</b>
              {winner.roster.map((c) => (
                <div key={c.id} className={`pick ${take === c.id ? 'on' : ''}`} onClick={() => setTake(c.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setTake(c.id)}>
                  <MiniCard card={c} kind={match.deck.imageKind} paid={c.paid} />
                </div>
              ))}
            </div>
            <div className="stack" style={{ gap: '0.4rem' }}>
              <b>Vereceğin kart ({loser.name})</b>
              {loser.roster.map((c) => (
                <div key={c.id} className={`pick ${give === c.id ? 'on' : ''}`} onClick={() => setGive(c.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setGive(c.id)}>
                  <MiniCard card={c} kind={match.deck.imageKind} paid={c.paid} />
                </div>
              ))}
            </div>
          </div>
          <div><button className="btn primary" disabled={take === null || give === null || busy} onClick={doSwap}>Takası yap</button></div>
        </section>
      )}

      {done && rematch && (
        <section className="panel glow stack">
          <h2>⚔️ Takas sonrası rövanş skoru</h2>
          <div className="result-grid">
            {match.players.map((p) => (
              <div key={p.seat} className="panel flat">
                <div className="row between"><b>{p.name}</b><span className="badge">önce {p.score}</span></div>
                <div className="total">{p.rematchScore}</div>
                <div className="stack" style={{ gap: '0.3rem' }}>
                  {p.roster.map((c) => <MiniCard key={c.id} card={c} kind={match.deck.imageKind} paid={c.paid} />)}
                </div>
                {p.rematchBreakdown!.effects.map((e) => (
                  <div key={e.relationId} className={`fx ${e.type}`}><span className="t">{e.type === 'synergy' ? '✨' : '💥'} {e.title}</span> <b className={e.points > 0 ? 'pts plus' : 'pts minus'}>{pts(e.points)}</b></div>
                ))}
              </div>
            ))}
          </div>
          <div className="winner-banner">
            {match.rematchWinnerSeat ? `Takas sonrası kazanan: ${match.players.find((p) => p.seat === match.rematchWinnerSeat)!.name}` : 'Takas sonrası berabere!'}
          </div>
        </section>
      )}
    </div>
  );
}

function PlayerResult({ p, items, step, winner, fresh, match }: { p: MatchPlayer; items: Item[]; step: number; winner: boolean; fresh: Set<number>; match: Match }) {
  const shown = items.slice(0, Math.min(step, items.length));
  const running = Math.round(shown.reduce((s, i) => s + i.points, 0) * 10) / 10;
  return (
    <section className={`panel stack ${winner ? 'glow' : ''}`} aria-label={`${p.name} puan dökümü`}>
      <div className="row between">
        <h2 style={{ margin: 0 }}>{p.isBot ? '🤖' : '👤'} {p.name} {winner && '🏆'}</h2>
        <span className="badge">{p.budgetLeft} TL kaldı</span>
      </div>
      <div className="total" data-testid={`score-${p.seat}`}>{running.toFixed(1)}</div>
      <div>
        {shown.map((i) => {
          if (i.kind === 'synergy' || i.kind === 'conflict') {
            return (
              <div key={i.key} className={`fx ${i.kind}`}>
                <div className="row between">
                  <span className="t">{i.kind === 'synergy' ? '✨ Uyum: ' : '💥 Uyumsuzluk: '}{i.label}</span>
                  <b className={`pts ${i.points > 0 ? 'plus' : 'minus'}`}>{pts(i.points)}</b>
                </div>
                <div className="small muted">{i.sub}</div>
                {i.relationId && fresh.has(i.relationId) && <span className="badge accent">YENİ KEŞİF!</span>}
              </div>
            );
          }
          return (
            <div key={i.key} className="line">
              <span><b>{i.label}</b>{i.sub && <div className="small muted">{i.sub}</div>}</span>
              <span className={`pts ${i.points >= 0 ? 'plus' : 'minus'}`}>{pts(i.points)}</span>
            </div>
          );
        })}
      </div>
      {step === 0 && <p className="muted center thinking">Puanlar hesaplanıyor</p>}
      <div className="stack" style={{ gap: '0.3rem' }}>
        {step > items.length && p.roster.map((c) => <MiniCard key={c.id} card={c} kind={match.deck.imageKind} paid={c.paid} />)}
      </div>
    </section>
  );
}
