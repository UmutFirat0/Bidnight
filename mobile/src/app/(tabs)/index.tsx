// Ana sayfa: tanıtım, alanlar ve koleksiyonlar, Keşif Defteri özeti, son maçlar.
import { router, useFocusEffect, Link } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useAuth } from '../../context/Auth';
import { api } from '../../lib/api';
import type { Category, DiscoveryDeck, MatchSummary } from '../../types';
import { Badge, Btn, ErrorBox, Panel, ProgressBar, Row, Screen, Spinner, T, space } from '../../components/ui';

export default function Home() {
  const { user, colors } = useAuth();
  const [cats, setCats] = useState<Category[] | null>(null);
  const [disc, setDisc] = useState<DiscoveryDeck[] | null>(null);
  const [recent, setRecent] = useState<MatchSummary[]>([]);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    api.catalog().then((r) => { setCats(r.categories); setError(''); }).catch((e) => setError(e.message));
    if (user) {
      api.discoveries().then((r) => setDisc(r.decks)).catch(() => {});
      api.myMatches().then((r) => setRecent(r.matches.slice(0, 3))).catch(() => {});
    } else { setDisc(null); setRecent([]); }
  }, [user]));

  const found = disc?.reduce((s, d) => s + d.found, 0) ?? 0;
  const total = disc?.reduce((s, d) => s + d.total, 0) ?? 0;

  return (
    <Screen>
      <Badge tone="accent" label="20 TL · 5 kart · 10 tur" />
      <T v="title">Rakibinle kapış, kadronu açık artırmada kur! 🔨</T>
      <T v="muted">Her tur bir kart açılır. Fiyatı yükselt ya da "Alsın" de. Bütçen sadece 20 TL: doğru kartı doğru fiyata almak her şey. Kadrodaki uyum ve uyumsuzluklar puanını değiştirir.</T>
      <Row>
        <Btn kind="primary" label="🔨 Oyuna Başla" onPress={() => router.navigate('/play')} />
        <Btn label="Nasıl oynanır?" onPress={() => router.push('/howto')} />
      </Row>

      <T v="h2" style={{ marginTop: space.md }}>Alanlar ve koleksiyonlar</T>
      {error ? <ErrorBox message={error} /> : null}
      {!cats && !error ? <Spinner /> : null}
      {cats?.map((c) => (
        <View key={c.id} style={{ gap: space.sm }}>
          <T bold>{c.emoji} {c.name} <T v="small">· {c.decks.length} koleksiyon</T></T>
          {c.decks.map((d) => (
            <Pressable key={d.id} onPress={() => router.navigate({ pathname: '/play', params: { deck: String(d.id) } })} accessibilityRole="button">
              <Panel style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <T v="title">{d.emoji}</T>
                <View style={{ flex: 1, gap: 2 }}>
                  <T bold>{d.name}</T>
                  <T v="small">{d.cardCount} kart · {d.relationCount} gizli kural</T>
                </View>
                <T v="accent">›</T>
              </Panel>
            </Pressable>
          ))}
        </View>
      ))}

      <Panel>
        <T v="h2">📖 Keşif Defteri</T>
        {!user ? (
          <T v="muted">Kadrondaki gizli uyum ve uyumsuzlukları keşfettikçe açılır. <Link href="/login" style={{ color: colors.primary }}>Giriş yap</Link> ve keşfetmeye başla.</T>
        ) : (
          <>
            <T v="muted">Keşfedilen kural: {found} / {total}</T>
            <ProgressBar value={found} max={total || 1} />
          </>
        )}
      </Panel>

      {user && recent.length > 0 ? (
        <View style={{ gap: space.sm }}>
          <T v="h2">Son maçların</T>
          {recent.map((m) => (
            <Pressable key={m.id} onPress={() => router.push(`/result/${m.id}`)}>
              <Panel>
                <T bold>{m.deckEmoji} {m.deckName} · {m.mode === 'bot' ? '🤖 Bot' : '👥 2 Kişi'}</T>
                <T v="muted">{m.name1} {m.score1} – {m.score2} {m.name2}</T>
              </Panel>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
