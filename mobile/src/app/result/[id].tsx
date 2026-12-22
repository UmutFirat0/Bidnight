// Maç sonucu: adım adım puan dökümü, takas ve rövanş skoru.
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { MiniCard } from '../../components/CardView';
import { Badge, Btn, ErrorBox, Panel, Row, Screen, Spinner, T, pts, space } from '../../components/ui';
import { useAuth } from '../../context/Auth';
import { api } from '../../lib/api';
import type { Breakdown, Match, MatchPlayer } from '../../types';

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
  const { id, fresh: freshParam } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const { user, colors } = useAuth();
  const [match, setMatch] = useState<Match | null>(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const [take, setTake] = useState<number | null>(null);
  const [give, setGive] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const fresh = useMemo(() => new Set((freshParam ?? '').split(',').filter(Boolean).map(Number)), [freshParam]);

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

  if (error) return <Screen><ErrorBox message={error} /></Screen>;
  if (!match) return <Screen><Spinner /></Screen>;

  const done = step > total;
  const [p1, p2] = match.players;
  const winner = match.winnerSeat ? match.players.find((p) => p.seat === match.winnerSeat)! : null;
  const loser = match.winnerSeat ? match.players.find((p) => p.seat !== match.winnerSeat)! : null;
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
    <Screen>
      <T v="small">{match.deck.emoji} {match.deck.name} · Ölçüt: {critName}{match.blind ? ' · Kör mod' : ''}</T>
      <Row>
        <Btn small label="⏩ Animasyonu atla" onPress={() => setStep(total + 1)} disabled={done} />
        <Btn small kind="primary" label="🔁 Yeni maç" onPress={() => router.replace('/play')} />
        <Btn small label="🏠 Ana sayfa" onPress={() => router.replace('/')} />
      </Row>

      {match.players.map((p, idx) => (
        <PlayerResult key={p.seat} p={p} items={items[idx]} step={step} winner={done && match.winnerSeat === p.seat} fresh={fresh} match={match} />
      ))}

      {done ? (
        <Panel active>
          <T v="h2" style={{ textAlign: 'center', color: colors.accent }}>
            {winner ? `🏆 Kazanan: ${winner.name}! (${winner.score} – ${loser!.score})` : `🤝 Berabere! (${p1.score} – ${p2.score})`}
          </T>
          {!user ? <T v="muted" style={{ textAlign: 'center' }}>Misafir olarak oynadın. <Link href="/login" style={{ color: colors.primary }}>Giriş yapınca</Link> Keşif Defterin ve geçmişin kaydedilir.</T> : null}
          {fresh.size > 0 ? (
            <View style={{ alignItems: 'center', gap: space.sm }}>
              <Badge tone="accent" label={`📖 ${fresh.size} yeni kural keşfettin!`} />
              <Btn small label="Keşif Defteri'ne bak" onPress={() => router.navigate('/discoveries')} />
            </View>
          ) : null}
        </Panel>
      ) : null}

      {canSwap && winner && loser ? (
        <Panel>
          <T v="h2">🔄 Takas zamanı: {loser.name}</T>
          <T v="muted">Kaybeden olarak kazananın kadrosundan bedavaya bir kart alıp, karşılığında kendi kartlarından birini verebilirsin. Kalan hak: {match.swapLimit - match.swapsUsed}</T>
          <T bold>Alacağın kart ({winner.name})</T>
          {winner.roster.map((c) => (
            <Pressable key={c.id} onPress={() => setTake(c.id)} accessibilityRole="button" style={{ borderColor: take === c.id ? colors.primary : 'transparent', borderWidth: 2, borderRadius: 12 }}>
              <MiniCard card={c} kind={match.deck.imageKind} paid={c.paid} />
            </Pressable>
          ))}
          <T bold>Vereceğin kart ({loser.name})</T>
          {loser.roster.map((c) => (
            <Pressable key={c.id} onPress={() => setGive(c.id)} accessibilityRole="button" style={{ borderColor: give === c.id ? colors.primary : 'transparent', borderWidth: 2, borderRadius: 12 }}>
              <MiniCard card={c} kind={match.deck.imageKind} paid={c.paid} />
            </Pressable>
          ))}
          <Btn kind="primary" label="Takası yap" onPress={doSwap} disabled={take === null || give === null || busy} />
        </Panel>
      ) : null}

      {done && rematch ? (
        <Panel active>
          <T v="h2">⚔️ Takas sonrası rövanş skoru</T>
          {match.players.map((p) => (
            <Panel key={p.seat} style={{ backgroundColor: colors.surface2 }}>
              <Row style={{ justifyContent: 'space-between' }}><T bold>{p.name}</T><Badge label={`önce ${p.score}`} /></Row>
              <T v="title" style={{ color: colors.accent }}>{p.rematchScore}</T>
              {p.roster.map((c) => <MiniCard key={c.id} card={c} kind={match.deck.imageKind} paid={c.paid} />)}
              {p.rematchBreakdown!.effects.map((e) => (
                <Row key={e.relationId} style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  <T v="muted" style={{ flex: 1 }}>{e.type === 'synergy' ? '✨' : '💥'} {e.title}</T>
                  <T bold style={{ color: e.points > 0 ? colors.good : colors.bad }}>{pts(e.points)}</T>
                </Row>
              ))}
            </Panel>
          ))}
          <T v="h2" style={{ textAlign: 'center', color: colors.accent }}>
            {match.rematchWinnerSeat ? `Takas sonrası kazanan: ${match.players.find((p) => p.seat === match.rematchWinnerSeat)!.name}` : 'Takas sonrası berabere!'}
          </T>
        </Panel>
      ) : null}
    </Screen>
  );
}

function PlayerResult({ p, items, step, winner, fresh, match }: { p: MatchPlayer; items: Item[]; step: number; winner: boolean; fresh: Set<number>; match: Match }) {
  const { colors } = useAuth();
  const shown = items.slice(0, Math.min(step, items.length));
  const running = Math.round(shown.reduce((s, i) => s + i.points, 0) * 10) / 10;
  return (
    <Panel active={winner}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="h2">{p.isBot ? '🤖' : '👤'} {p.name} {winner ? '🏆' : ''}</T>
        <Badge label={`${p.budgetLeft} TL kaldı`} />
      </Row>
      <T testID={`score-${p.seat}`} v="title" style={{ color: colors.accent }}>{running.toFixed(1)}</T>
      {shown.map((i) => {
        const fx = i.kind === 'synergy' || i.kind === 'conflict';
        return (
          <View key={i.key} style={{ backgroundColor: fx ? colors.surface2 : 'transparent', borderRadius: 10, padding: fx ? 8 : 0, gap: 2 }}>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <T bold style={{ flex: 1 }}>{fx ? (i.kind === 'synergy' ? '✨ Uyum: ' : '💥 Uyumsuzluk: ') : ''}{i.label}</T>
              <T bold style={{ color: i.points >= 0 ? colors.good : colors.bad }}>{pts(i.points)}</T>
            </Row>
            <T v="small">{i.sub}</T>
            {i.relationId && fresh.has(i.relationId) ? <Badge tone="accent" label="YENİ KEŞİF!" /> : null}
          </View>
        );
      })}
      {step === 0 ? <T v="muted" style={{ textAlign: 'center' }}>Puanlar hesaplanıyor…</T> : null}
      {step > items.length ? <View style={{ gap: 6 }}>{p.roster.map((c) => <MiniCard key={c.id} card={c} kind={match.deck.imageKind} paid={c.paid} />)}</View> : null}
    </Panel>
  );
}
