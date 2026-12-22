import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../services/api.ts';
import { useGame } from '../context/GameContext.tsx';
import { applyAction, BUDGET, newGame, ROSTER_SIZE, ROUND_COUNT, type Action, type GameState, type RoundResult, type Seat } from '../game/engine.ts';
import { botAction } from '../game/bot.ts';
import type { Card, DeckDetail } from '../types.ts';
import CardView, { MiniCard } from '../components/CardView.tsx';
import { ErrorBox, Spinner } from '../components/ui.tsx';

const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};
const critScore = (c: Card, key: string) => (key === 'c1' ? c.s1 : key === 'c2' ? c.s2 : (c.s1 + c.s2) / 2);

export default function Auction() {
  const { setup } = useGame();
  if (!setup) return <Navigate to="/oyun/kur" replace />;
  return <AuctionBoard />;
}

function AuctionBoard() {
  const { setup } = useGame();
  const nav = useNavigate();
  const s = setup!;
  const [data, setData] = useState<{ deck: DeckDetail; cards: Card[] } | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [draft, setDraft] = useState(1);
  const [stamp, setStamp] = useState<RoundResult | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const shownResults = useRef(0);

  // Koleksiyonu yükle, 10 rastgele kart seç, oyunu başlat
  useEffect(() => {
    let alive = true;
    api.deck(s.deckId).then((r) => {
      if (!alive) return;
      if (r.cards.length < ROUND_COUNT) { setError(`Bu koleksiyonda en az ${ROUND_COUNT} kart olmalı.`); return; }
      setData(r);
      setGame(newGame([s.name1, s.name2], [false, s.mode === 'bot'], shuffle(r.cards).slice(0, ROUND_COUNT).map((c) => c.id)));
    }).catch((e) => setError(e.message));
    return () => { alive = false; };
  }, [s]);

  const cardMap = useMemo(() => new Map(data?.cards.map((c) => [c.id, c])), [data]);
  const pending = game?.pending ?? null;
  const currentCard = game && !game.finished ? cardMap.get(game.cardOrder[game.round]) : undefined;

  const dispatch = useCallback((a: Action) => {
    setGame((g) => {
      if (!g) return g;
      try { return applyAction(g, a); } catch (e) { setMessage((e as Error).message); return g; }
    });
  }, []);

  // Her tur sonucunda "SATILDI" damgasını kısa süre göster
  useEffect(() => {
    if (!game || game.results.length === shownResults.current) return;
    shownResults.current = game.results.length;
    setStamp(game.results[game.results.length - 1]);
    const t = setTimeout(() => setStamp(null), 1500);
    return () => clearTimeout(t);
  }, [game]);

  // Teklif aralığı değişince taslak fiyatı sıfırla
  useEffect(() => {
    if (pending?.kind === 'bid') setDraft(pending.min);
    setMessage('');
  }, [pending?.kind === 'bid' ? `${pending.actor}-${pending.min}` : pending?.kind, game?.round]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bot hamlesi ve otomatik dağıtım (damga süresince beklenir)
  useEffect(() => {
    if (!game || !pending || stamp || !currentCard) return;
    const isAuto = pending.kind === 'auto';
    const actor = pending.kind === 'bid' || pending.kind === 'choice' ? pending.actor : null;
    const botTurn = actor !== null && game.players[actor].isBot;
    if (!isAuto && !botTurn) return;
    const delay = isAuto ? 1900 : 900 + Math.random() * 700;
    const t = setTimeout(() => {
      if (isAuto) dispatch({ type: 'ack' });
      else dispatch(botAction(game, actor!, critScore(currentCard, s.criterionKey), s.personality));
    }, delay);
    return () => clearTimeout(t);
  }, [game, pending, stamp, currentCard, dispatch, s.criterionKey, s.personality]);

  // Oyun bitince maçı sunucuya kaydet
  useEffect(() => {
    if (!game?.finished || stamp || saving) return;
    setSaving(true);
    api.createMatch({
      deckId: s.deckId, mode: s.mode, criterionKey: s.criterionKey, blind: s.blind, swapLimit: s.swapLimit,
      botPersonality: s.mode === 'bot' ? s.personality : null,
      players: [{ seat: 1, name: s.name1, isBot: false }, { seat: 2, name: s.name2, isBot: s.mode === 'bot' }],
      rounds: game.results.map((r) => ({ cardId: r.cardId, starterSeat: r.starter, winnerSeat: r.winner, price: r.price, outcome: r.outcome, bids: r.bids })),
    }).then((r) => nav(`/sonuc/${r.id}`, { state: { newDiscoveries: r.newDiscoveries } }))
      .catch((e) => { setError(e.message); setSaving(false); });
  }, [game?.finished, stamp]); // eslint-disable-line react-hooks/exhaustive-deps

  const humanActor: Seat | null = pending && !stamp && (pending.kind === 'bid' || pending.kind === 'choice') && !game!.players[pending.actor].isBot ? pending.actor : null;

  const inc = () => pending?.kind === 'bid' && setDraft((d) => Math.min(pending.max, d + 1));
  const dec = () => pending?.kind === 'bid' && setDraft((d) => Math.max(pending.min, d - 1));
  const confirmBid = () => pending?.kind === 'bid' && pending.canRaise && dispatch({ type: 'bid', amount: draft });
  const pass = () => pending?.kind === 'bid' && pending.canPass && dispatch({ type: 'pass' });

  // Klavye: ↑/↓ fiyat, Enter teklif, Boşluk/A "Alsın", 1/2 alma-bırakma kararı
  useEffect(() => {
    if (!humanActor || !pending) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
      if (pending.kind === 'bid') {
        if (e.key === 'ArrowUp') { e.preventDefault(); inc(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); dec(); }
        else if (e.key === 'Enter') { e.preventDefault(); confirmBid(); }
        else if (e.key === ' ' || e.key.toLowerCase() === 'a') { e.preventDefault(); pass(); }
      } else if (pending.kind === 'choice') {
        if (e.key === '1' || e.key.toLowerCase() === 'a') dispatch({ type: 'choice', pick: 'take' });
        if (e.key === '2' || e.key.toLowerCase() === 'b') dispatch({ type: 'choice', pick: 'leave' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (error) return <div className="stack"><ErrorBox message={error} /><button className="btn" onClick={() => nav('/oyun/kur')}>Kuruluma dön</button></div>;
  if (!data || !game) return <Spinner />;
  if (game.finished) return <div className="stack center"><h2>Maç bitti!</h2><p className="muted">Puanlar hesaplanıyor…</p><Spinner /></div>;

  const name = (seat: Seat) => game.players[seat].name;
  const status = (() => {
    if (!pending) return '';
    if (pending.kind === 'auto') return pending.reason;
    if (pending.kind === 'choice') return `${name(pending.rival)} kalmadı! ${name(pending.actor)}, kartı 1 TL'ye alabilir ya da rakibine bırakabilir.`;
    if (!pending.last) return `${name(pending.actor)} açılış teklifini veriyor (en az 1 TL).`;
    return `${name(pending.last.seat)}: ${pending.last.amount} TL. Sıra ${name(pending.actor)}'da.${pending.canRaise ? '' : ' Bütçen yetmiyor, "Alsın" demelisin.'}`;
  })();

  const lastBid = game.bids[game.bids.length - 1];
  const roundCard = currentCard!;

  return (
    <div>
      <div className="auction-top">
        <div className="row">
          <span className="badge accent">Tur {game.round + 1} / {ROUND_COUNT}</span>
          <b>{data.deck.emoji} {data.deck.name}</b>
          <span className="badge">Ölçüt: {s.criterionKey === 'karma' ? 'Karma' : s.criterionKey === 'c1' ? data.deck.criteria[0].name : data.deck.criteria[1].name}</span>
          {s.blind && <span className="badge">🕶️ Kör mod</span>}
        </div>
        <button className="btn small ghost" onClick={() => confirm('Maçtan çıkarsan ilerleme kaybolur. Çıkılsın mı?') && nav('/')}>Maçtan çık</button>
      </div>

      <div className="auction-grid">
        <PlayerPanel game={game} seat={1} active={pending?.kind !== 'auto' && actorOf(pending) === 1} deck={data.deck} cardMap={cardMap} />

        <section className="stage" aria-live="polite">
          <CardView key={roundCard.id} card={roundCard} deck={data.deck} criterion={s.criterionKey} hideScores={s.blind} large animate />

          <div className="panel bid-board">
            <span className="muted small">Güncel teklif</span>
            <div key={lastBid?.amount ?? 0} className={`amount ${lastBid ? 'bump' : ''}`}>{lastBid ? `${lastBid.amount} TL` : '—'}</div>
            <span className="muted small">{lastBid ? `${name(lastBid.seat)} teklif verdi` : 'Henüz teklif yok'}</span>
          </div>

          <div className="panel controls">
            <div className={`status-line ${humanActor === null && pending?.kind !== 'auto' ? 'thinking' : ''}`}>{status}</div>

            {humanActor !== null && pending?.kind === 'bid' && (
              <>
                <div className="stepper" aria-label="Teklif miktarı">
                  <button className="btn" data-testid="dec" onClick={dec} disabled={draft <= pending.min || !pending.canRaise} aria-label="Fiyatı azalt">−</button>
                  <div className="value" data-testid="draft">{pending.canRaise ? `${draft} TL` : '—'}</div>
                  <button className="btn" data-testid="inc" onClick={inc} disabled={draft >= pending.max || !pending.canRaise} aria-label="Fiyatı artır">+</button>
                </div>
                <div className="action-row">
                  <button className="btn primary big" data-testid="bid" onClick={confirmBid} disabled={!pending.canRaise}>Teklif Ver <kbd>Enter</kbd></button>
                  <button className="btn big" data-testid="pass" onClick={pass} disabled={!pending.canPass}>Alsın! <kbd>Boşluk</kbd></button>
                </div>
                <div className="hint-keys"><span><kbd>↑</kbd> <kbd>↓</kbd> fiyat</span><span><kbd>Enter</kbd> teklif ver</span><span><kbd>Boşluk</kbd> / <kbd>A</kbd> alsın</span></div>
              </>
            )}
            {humanActor !== null && pending?.kind === 'choice' && (
              <div className="action-row">
                <button className="btn primary big" data-testid="take" onClick={() => dispatch({ type: 'choice', pick: 'take' })}>1 TL'ye al <kbd>1</kbd></button>
                <button className="btn big" data-testid="leave" onClick={() => dispatch({ type: 'choice', pick: 'leave' })}>Rakibe bırak (0 TL) <kbd>2</kbd></button>
              </div>
            )}
            {message && <ErrorBox message={message} />}
          </div>
        </section>

        <PlayerPanel game={game} seat={2} active={pending?.kind !== 'auto' && actorOf(pending) === 2} deck={data.deck} cardMap={cardMap} />
      </div>

      {stamp && (
        <div className="stamp-wrap" aria-live="assertive">
          <div className="stamp">
            <span className="big">{stamp.outcome === 'birakildi' ? 'BIRAKILDI!' : stamp.price === 0 ? 'BEDAVA!' : 'SATILDI!'}</span>
            <span className="sub">{cardMap.get(stamp.cardId)?.name} → {name(stamp.winner)} · {stamp.price} TL</span>
          </div>
        </div>
      )}
    </div>
  );
}

function actorOf(p: GameState['pending']): Seat | null {
  return p && (p.kind === 'bid' || p.kind === 'choice') ? p.actor : null;
}

function PlayerPanel({ game, seat, active, deck, cardMap }: { game: GameState; seat: Seat; active: boolean; deck: DeckDetail; cardMap: Map<number, Card> }) {
  const p = game.players[seat];
  const slots = Array.from({ length: ROSTER_SIZE }, (_, i) => p.roster[i]);
  return (
    <section className={`panel player-panel ${active ? 'active' : ''}`} aria-label={`${p.name} paneli`}>
      <div className="who">
        <h3 style={{ margin: 0 }}>{p.isBot ? '🤖' : '👤'} {p.name}</h3>
        {active && <span className="badge accent">Sıra sende</span>}
      </div>
      <div key={p.budget} className="budget bump">
        <span className="muted small">Kalan bütçe</span>
        <span className={`money ${p.budget <= 3 ? 'low' : ''}`} data-testid={`budget-${seat}`}>{p.budget} TL</span>
        <div className="progress"><span style={{ width: `${(p.budget / BUDGET) * 100}%` }} /></div>
      </div>
      <div className="stack" style={{ gap: '0.4rem' }}>
        {slots.map((slot, i) => {
          const card = slot ? cardMap.get(slot.cardId) : undefined;
          return card ? (
            <MiniCard key={slot.cardId} card={card} kind={deck.imageKind} paid={slot.paid} isNew={i === p.roster.length - 1} />
          ) : (
            <div key={`e${i}`} className="mini empty">Boş slot {i + 1}</div>
          );
        })}
      </div>
    </section>
  );
}
