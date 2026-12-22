// Açık artırma ekranı: oyun motoru cihazda çalışır, maç bitince sunucuya kaydedilir.
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { CardView, MiniCard } from '../components/CardView';
import { Badge, Btn, ErrorBox, Panel, ProgressBar, Row, Screen, Spinner, T, space } from '../components/ui';
import { useAuth } from '../context/Auth';
import { useGame } from '../context/Game';
import { applyAction, BUDGET, newGame, ROSTER_SIZE, ROUND_COUNT, type Action, type GameState, type RoundResult, type Seat } from '../game/engine';
import { botAction } from '../game/bot';
import { api } from '../lib/api';
import type { Card, DeckDetail } from '../types';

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
  if (!setup) return <Redirect href="/play" />;
  return <Board />;
}

function Board() {
  const { setup } = useGame();
  const { colors } = useAuth();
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

  // Her tur sonunda "SATILDI" kutusunu kısa süre göster
  useEffect(() => {
    if (!game || game.results.length === shownResults.current) return;
    shownResults.current = game.results.length;
    setStamp(game.results[game.results.length - 1]);
    const t = setTimeout(() => setStamp(null), 1500);
    return () => clearTimeout(t);
  }, [game]);

  // Teklif aralığı değişince taslak fiyatı sıfırla
  const bidKey = pending?.kind === 'bid' ? `${pending.actor}-${pending.min}` : pending?.kind;
  useEffect(() => {
    if (pending?.kind === 'bid') setDraft(pending.min);
    setMessage('');
  }, [bidKey, game?.round]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bot hamlesi ve otomatik dağıtım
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
    }).then((r) => router.replace({ pathname: '/result/[id]', params: { id: String(r.id), fresh: r.newDiscoveries.join(',') } }))
      .catch((e) => { setError(e.message); setSaving(false); });
  }, [game?.finished, stamp]); // eslint-disable-line react-hooks/exhaustive-deps

  const humanActor: Seat | null = pending && !stamp && (pending.kind === 'bid' || pending.kind === 'choice') && !game!.players[pending.actor].isBot ? pending.actor : null;
  const inc = () => pending?.kind === 'bid' && setDraft((d) => Math.min(pending.max, d + 1));
  const dec = () => pending?.kind === 'bid' && setDraft((d) => Math.max(pending.min, d - 1));
  const confirmBid = () => pending?.kind === 'bid' && pending.canRaise && dispatch({ type: 'bid', amount: draft });
  const pass = () => pending?.kind === 'bid' && pending.canPass && dispatch({ type: 'pass' });

  function leave() {
    const go = () => router.replace('/');
    if (Platform.OS === 'web') { if (confirm('Maçtan çıkarsan ilerleme kaybolur. Çıkılsın mı?')) go(); return; }
    Alert.alert('Maçtan çık', 'İlerleme kaybolur. Çıkılsın mı?', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Çık', style: 'destructive', onPress: go }]);
  }

  if (error) return <Screen><ErrorBox message={error} /><Btn label="Kuruluma dön" onPress={() => router.replace('/play')} /></Screen>;
  if (!data || !game) return <Screen><Spinner /></Screen>;
  if (game.finished) return <Screen><T v="h2" style={{ textAlign: 'center' }}>Maç bitti!</T><T v="muted" style={{ textAlign: 'center' }}>Puanlar hesaplanıyor…</T><Spinner /></Screen>;

  const name = (seat: Seat) => game.players[seat].name;
  const status = (() => {
    if (!pending) return '';
    if (pending.kind === 'auto') return pending.reason;
    if (pending.kind === 'choice') return `${name(pending.rival)} kalmadı! ${name(pending.actor)}, kartı 1 TL'ye alabilir ya da rakibine bırakabilir.`;
    if (!pending.last) return `${name(pending.actor)} açılış teklifini veriyor (en az 1 TL).`;
    return `${name(pending.last.seat)}: ${pending.last.amount} TL. Sıra ${name(pending.actor)}'da.${pending.canRaise ? '' : ' Bütçen yetmiyor, "Alsın" demelisin.'}`;
  })();
  const lastBid = game.bids[game.bids.length - 1];
  const critLabel = s.criterionKey === 'karma' ? 'Karma' : s.criterionKey === 'c1' ? data.deck.criteria[0].name : data.deck.criteria[1].name;
  const active = pending && pending.kind !== 'auto' ? pending.actor : null;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row>
          <Badge tone="accent" label={`Tur ${game.round + 1} / ${ROUND_COUNT}`} />
          <Badge label={`Ölçüt: ${critLabel}`} />
          {s.blind ? <Badge label="🕶️ Kör mod" /> : null}
        </Row>
        <Btn small label="Çık" onPress={leave} />
      </Row>
      <T bold>{data.deck.emoji} {data.deck.name}</T>

      <CardView key={currentCard!.id} card={currentCard!} deck={data.deck} criterion={s.criterionKey} hideScores={s.blind} />

      <Panel style={{ alignItems: 'center' }}>
        <T v="small">Güncel teklif</T>
        <T v="title" style={{ color: colors.accent }}>{lastBid ? `${lastBid.amount} TL` : '—'}</T>
        <T v="small">{lastBid ? `${name(lastBid.seat)} teklif verdi` : 'Henüz teklif yok'}</T>
      </Panel>

      <Panel active={humanActor !== null}>
        <T v="muted">{status}</T>
        {humanActor !== null && pending?.kind === 'bid' ? (
          <>
            <Row style={{ justifyContent: 'center', gap: space.lg }}>
              <Btn testID="dec" label="−" onPress={dec} disabled={draft <= pending.min || !pending.canRaise} style={{ width: 64 }} />
              <T v="title" style={{ minWidth: 90, textAlign: 'center' }}>{pending.canRaise ? `${draft} TL` : '—'}</T>
              <Btn testID="inc" label="+" onPress={inc} disabled={draft >= pending.max || !pending.canRaise} style={{ width: 64 }} />
            </Row>
            <Btn testID="bid" kind="primary" label="Teklif Ver" onPress={confirmBid} disabled={!pending.canRaise} />
            <Btn testID="pass" label="Alsın!" onPress={pass} disabled={!pending.canPass} />
          </>
        ) : null}
        {humanActor !== null && pending?.kind === 'choice' ? (
          <>
            <Btn testID="take" kind="primary" label="1 TL'ye al" onPress={() => dispatch({ type: 'choice', pick: 'take' })} />
            <Btn testID="leave" label="Rakibe bırak (0 TL)" onPress={() => dispatch({ type: 'choice', pick: 'leave' })} />
          </>
        ) : null}
        {message ? <ErrorBox message={message} /> : null}
      </Panel>

      <PlayerPanel game={game} seat={1} active={active === 1} deck={data.deck} cardMap={cardMap} />
      <PlayerPanel game={game} seat={2} active={active === 2} deck={data.deck} cardMap={cardMap} />

      {stamp ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 220, alignItems: 'center' }}>
          <View style={{ backgroundColor: colors.surface, borderColor: colors.accent, borderWidth: 3, borderRadius: 14, padding: space.lg, alignItems: 'center', transform: [{ rotate: '-6deg' }] }}>
            <T v="title" style={{ color: colors.accent }}>{stamp.outcome === 'birakildi' ? 'BIRAKILDI!' : stamp.price === 0 ? 'BEDAVA!' : 'SATILDI!'}</T>
            <T v="muted">{cardMap.get(stamp.cardId)?.name} → {name(stamp.winner)} · {stamp.price} TL</T>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

function PlayerPanel({ game, seat, active, deck, cardMap }: { game: GameState; seat: Seat; active: boolean; deck: DeckDetail; cardMap: Map<number, Card> }) {
  const { colors } = useAuth();
  const p = game.players[seat];
  const slots = Array.from({ length: ROSTER_SIZE }, (_, i) => p.roster[i]);
  return (
    <Panel active={active}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="h2">{p.isBot ? '🤖' : '👤'} {p.name}</T>
        {active ? <Badge tone="accent" label="Sıra sende" /> : null}
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="muted">Kalan bütçe</T>
        <T testID={`budget-${seat}`} v="h2" style={{ color: p.budget <= 3 ? colors.bad : colors.accent }}>{p.budget} TL</T>
      </Row>
      <ProgressBar value={p.budget} max={BUDGET} />
      <View style={{ gap: 6 }}>
        {slots.map((slot, i) => {
          const card = slot ? cardMap.get(slot.cardId) : undefined;
          return card ? (
            <MiniCard key={slot.cardId} card={card} kind={deck.imageKind} paid={slot.paid} isNew={i === p.roster.length - 1} />
          ) : (
            <View key={`e${i}`} style={{ borderColor: colors.border, borderWidth: 1, borderStyle: 'dashed', borderRadius: 10, padding: 10 }}><T v="small">Boş slot {i + 1}</T></View>
          );
        })}
      </View>
    </Panel>
  );
}
