// Oyuncunun geçmiş maçları.
import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable } from 'react-native';
import { useAuth } from '../context/Auth';
import { api } from '../lib/api';
import type { MatchSummary } from '../types';
import { Badge, ErrorBox, Panel, Row, Screen, Spinner, T } from '../components/ui';

export default function History() {
  const { user, colors } = useAuth();
  const [rows, setRows] = useState<MatchSummary[] | null>(null);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    if (!user) return;
    api.myMatches().then((r) => setRows(r.matches)).catch((e) => setError(e.message));
  }, [user]));
  if (!user) return <Screen><T v="muted">Geçmişi görmek için <Link href="/login" style={{ color: colors.primary }}>giriş yap</Link>.</T></Screen>;
  if (error) return <Screen><ErrorBox message={error} /></Screen>;
  if (!rows) return <Screen><Spinner /></Screen>;
  const wins = rows.filter((m) => m.winnerSeat === 1).length;
  return (
    <Screen>
      <T v="muted">{rows.length} maç · {wins} galibiyet</T>
      {rows.length === 0 ? <Panel><T v="muted">Henüz maç oynamadın. Oyna sekmesinden ilk maçını kur!</T></Panel> : rows.map((m) => (
        <Pressable key={m.id} onPress={() => router.push(`/result/${m.id}`)}>
          <Panel>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
              <T bold>{m.deckEmoji} {m.deckName}</T>
              {m.winnerSeat === 1 ? <Badge tone="good" label="Galibiyet" /> : m.winnerSeat === 2 ? <Badge tone="bad" label="Mağlubiyet" /> : <Badge label="Beraberlik" />}
            </Row>
            <T v="muted">{m.name1} {m.score1} – {m.score2} {m.name2} · {m.mode === 'bot' ? '🤖 Bot' : '👥 2 Kişi'}</T>
            <T v="small">{new Date(m.createdAt.replace(' ', 'T') + 'Z').toLocaleString('tr-TR')}</T>
          </Panel>
        </Pressable>
      ))}
    </Screen>
  );
}
