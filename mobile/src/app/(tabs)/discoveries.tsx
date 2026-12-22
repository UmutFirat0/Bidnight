// Keşif Defteri: kadrolarda yakalanan uyum ve uyumsuzluklar.
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../context/Auth';
import { api } from '../../lib/api';
import type { DiscoveryDeck } from '../../types';
import { Badge, ErrorBox, Panel, ProgressBar, Row, Screen, Seg, Spinner, T, space } from '../../components/ui';

type Filter = 'hepsi' | 'synergy' | 'conflict' | 'gizli';

export default function Discoveries() {
  const { user, colors } = useAuth();
  const [decks, setDecks] = useState<DiscoveryDeck[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('hepsi');

  useFocusEffect(useCallback(() => {
    if (!user) return;
    api.discoveries().then((r) => { setDecks(r.decks); setError(''); }).catch((e) => setError(e.message));
  }, [user]));

  if (!user) {
    return (
      <Screen>
        <T v="title">📖 Keşif Defteri</T>
        <Panel><T v="muted">Keşif Defteri hesabına bağlıdır. <Link href="/login" style={{ color: colors.primary }}>Giriş yap veya kayıt ol</Link>, sonra oynadıkça kurallar burada açılır.</T></Panel>
      </Screen>
    );
  }
  if (error) return <Screen><ErrorBox message={error} /></Screen>;
  if (!decks) return <Screen><Spinner /></Screen>;
  const found = decks.reduce((s, d) => s + d.found, 0);
  const total = decks.reduce((s, d) => s + d.total, 0);

  return (
    <Screen>
      <T v="title">📖 Keşif Defteri</T>
      <T v="muted">Kadrolarında uyum ve uyumsuzluk yakaladıkça kurallar burada açılır. Toplam: {found} / {total}</T>
      <ProgressBar value={found} max={total || 1} />
      <Seg<Filter> value={filter} onChange={setFilter} options={[{ key: 'hepsi', label: 'Hepsi' }, { key: 'synergy', label: '✨ Uyumlar' }, { key: 'conflict', label: '💥 Uyumsuzluklar' }, { key: 'gizli', label: '❓ Gizli' }]} />
      {decks.map((d) => {
        const items = d.items.filter((i) => filter === 'hepsi' || (filter === 'gizli' ? !i.discovered : i.discovered && i.type === filter));
        return (
          <View key={d.id} style={{ gap: space.sm }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="h2">{d.emoji} {d.name}</T>
              <Badge tone="accent" label={`${d.found} / ${d.total}`} />
            </Row>
            <ProgressBar value={d.found} max={d.total || 1} />
            {items.map((i) => i.discovered ? (
              <Panel key={i.id} style={{ backgroundColor: colors.surface2 }}>
                <Badge tone={i.type === 'synergy' ? 'good' : 'bad'} label={i.type === 'synergy' ? `✨ Uyum +${i.bonus}` : `💥 Uyumsuzluk −${i.bonus}`} />
                <T bold>{i.title}</T>
                <T v="small">{i.members ? (i.members[0] === i.members[1] ? `${i.members[0]} (aynı grup)` : i.members.join(' + ')) : ''}</T>
                <T v="muted">{i.reason}</T>
              </Panel>
            ) : (
              <Panel key={i.id} style={{ backgroundColor: colors.surface2, opacity: 0.7 }}>
                <T bold>???</T>
                <T v="small">Keşfetmek için doğru kadroyu kur</T>
              </Panel>
            ))}
            {items.length === 0 ? <T v="muted">Bu filtrede gösterilecek kural yok.</T> : null}
          </View>
        );
      })}
    </Screen>
  );
}
