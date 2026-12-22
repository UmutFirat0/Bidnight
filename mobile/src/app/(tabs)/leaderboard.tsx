// Liderlik tablosu: en çok kazananlar ve en yüksek puanlı kadrolar.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable } from 'react-native';
import { api } from '../../lib/api';
import { ErrorBox, Panel, Row, Screen, Spinner, T } from '../../components/ui';

export default function Leaderboard() {
  const [data, setData] = useState<{ players: any[]; rosters: any[] } | null>(null);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => { api.leaderboard().then((r) => { setData(r); setError(''); }).catch((e) => setError(e.message)); }, []));
  if (error) return <Screen><ErrorBox message={error} /></Screen>;
  if (!data) return <Screen><Spinner /></Screen>;
  const medal = (i: number) => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`);
  return (
    <Screen>
      <T v="title">🏆 Liderlik</T>
      <T v="h2">En çok kazananlar</T>
      {data.players.length === 0 ? <Panel><T v="muted">Henüz kayıtlı oyuncu maçı yok.</T></Panel> : data.players.map((p, i) => (
        <Panel key={p.username}>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
            <T bold>{medal(i)} {p.username}</T>
            <T v="accent">{p.wins} galibiyet</T>
          </Row>
          <T v="small">{p.matches} maç · ort. puan {p.avg_score} · en iyi {p.best_score}</T>
        </Panel>
      ))}
      <T v="h2">En yüksek puanlı kadrolar</T>
      {data.rosters.length === 0 ? <Panel><T v="muted">Henüz maç yok.</T></Panel> : data.rosters.map((r) => (
        <Pressable key={`${r.match_id}-${r.player}`} onPress={() => router.push(`/result/${r.match_id}`)}>
          <Panel>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
              <T bold>{r.player}</T>
              <T v="accent">{r.score} puan</T>
            </Row>
            <T v="small">{r.deck_emoji} {r.deck_name} · detay için dokun</T>
          </Panel>
        </Pressable>
      ))}
    </Screen>
  );
}
