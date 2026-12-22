// Maç kurulumu: alan > koleksiyon, rakip, ölçüt ve ek ayarlar.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useAuth } from '../../context/Auth';
import { useGame } from '../../context/Game';
import { PERSONALITIES, type Personality } from '../../game/bot';
import { api } from '../../lib/api';
import type { Category, CriterionKey } from '../../types';
import { Btn, ErrorBox, Panel, Screen, Seg, Spinner, T, space } from '../../components/ui';

export default function Play() {
  const { user, colors } = useAuth();
  const { setup, setSetup } = useGame();
  const params = useLocalSearchParams<{ deck?: string }>();
  const [cats, setCats] = useState<Category[] | null>(null);
  const [error, setError] = useState('');
  const [deckId, setDeckId] = useState<number | null>(setup?.deckId ?? null);
  const [catPick, setCatPick] = useState<number | null>(null);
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

  // Ana sayfadan bir koleksiyona dokunulduysa onu seç
  useEffect(() => {
    const id = Number(params.deck);
    if (id) { setDeckId(id); setCatPick(null); setCriterion('karma'); }
  }, [params.deck]);

  const deck = cats?.flatMap((c) => c.decks).find((d) => d.id === deckId);
  const activeCat = cats?.find((c) => c.id === (catPick ?? cats.find((x) => x.decks.some((d) => d.id === deckId))?.id)) ?? cats?.[0];
  const p1 = user ? user.username : name1.trim();
  const p2 = mode === 'bot' ? `Bot (${PERSONALITIES[personality].label})` : name2.trim();
  const valid = !!deck && p1.length >= 2 && p2.length >= 2 && p1 !== p2;

  function start() {
    if (!deck) return;
    setSetup({ deckId: deck.id, mode, criterionKey: criterion, blind, swapLimit: swap, name1: p1, name2: p2, personality });
    router.push('/auction');
  }

  if (error) return <Screen><ErrorBox message={error} /></Screen>;
  if (!cats) return <Screen><Spinner /></Screen>;

  const input = { backgroundColor: colors.surface2, borderColor: colors.border, borderWidth: 1, borderRadius: 10, padding: 12, color: colors.text, fontSize: 15 } as const;

  return (
    <Screen>
      <Panel>
        <T v="h2">1. Alan ve koleksiyon</T>
        <Seg options={cats.map((c) => ({ key: c.id, label: `${c.emoji} ${c.name}` }))} value={activeCat?.id ?? 0} onChange={setCatPick} />
        {activeCat ? <T v="small">{activeCat.description}</T> : null}
        {activeCat?.decks.map((d) => {
          const on = d.id === deckId;
          return (
            <Pressable key={d.id} onPress={() => { setDeckId(d.id); setCriterion('karma'); }} accessibilityRole="button" accessibilityState={{ selected: on }}
              style={{ backgroundColor: colors.surface2, borderColor: on ? colors.primary : colors.border, borderWidth: on ? 2 : 1, borderRadius: 12, padding: space.md, gap: 2 }}>
              <T bold>{d.emoji} {d.name}</T>
              <T v="small">{d.cardCount} kart · {d.relationCount} gizli kural</T>
            </Pressable>
          );
        })}
      </Panel>

      <Panel>
        <T v="h2">2. Rakip</T>
        <Seg options={[{ key: 'bot', label: '🤖 Botla oyna' }, { key: 'duo', label: '👥 Aynı cihazda 2 kişi' }]} value={mode} onChange={setMode} />
        {user ? <T v="muted">1. Oyuncu: <T bold>{user.username}</T> (hesabın)</T> : (
          <TextInput style={input} placeholder="1. oyuncu takma adı" placeholderTextColor={colors.muted} value={name1} onChangeText={setName1} maxLength={20} />
        )}
        {mode === 'duo' ? (
          <TextInput style={input} placeholder="2. oyuncu takma adı" placeholderTextColor={colors.muted} value={name2} onChangeText={setName2} maxLength={20} />
        ) : (
          <View style={{ gap: space.sm }}>
            <T v="muted">Bot kişiliği</T>
            <Seg options={(Object.keys(PERSONALITIES) as Personality[]).map((k) => ({ key: k, label: PERSONALITIES[k].label }))} value={personality} onChange={setPersonality} />
            <T v="small">{PERSONALITIES[personality].description}</T>
          </View>
        )}
        {!user ? <T v="small">Misafir olarak oynuyorsun: geçmişin ve Keşif Defterin tutulmaz. Hesapla oynamak için Profil sekmesinden giriş yap.</T> : null}
        {p1 && p1 === p2 ? <ErrorBox message="İki oyuncunun adı farklı olmalı." /> : null}
      </Panel>

      <Panel>
        <T v="h2">3. Değerlendirme ölçütü</T>
        <Seg
          options={[{ key: 'c1' as CriterionKey, label: deck?.criteria[0]?.name ?? 'Ölçüt 1' }, { key: 'c2' as CriterionKey, label: deck?.criteria[1]?.name ?? 'Ölçüt 2' }, { key: 'karma' as CriterionKey, label: 'Karma' }]}
          value={criterion} onChange={setCriterion}
        />
        <T v="small">Karma, iki ölçütün ortalamasıdır ve dengeli kadro kazandırır.</T>
      </Panel>

      <Panel>
        <T v="h2">4. Ek ayarlar</T>
        <Seg options={[{ key: 'k0', label: 'Normal' }, { key: 'k1', label: '🕶️ Kör mod' }]} value={blind ? 'k1' : 'k0'} onChange={(k) => setBlind(k === 'k1')} />
        <T v="small">Kör modda kart puanları gizlenir.</T>
        <T v="muted">Kaybedenin takas hakkı</T>
        <Seg options={[{ key: 0, label: 'Yok' }, { key: 1, label: '1 kart' }, { key: 2, label: '2 kart' }]} value={swap} onChange={setSwap} />
      </Panel>

      <Btn kind="primary" label="🔨 Açık Artırmayı Başlat" onPress={start} disabled={!valid} testID="start" />
      {!valid ? <T v="small">{!p1 || p1.length < 2 ? 'Bir takma ad yaz (en az 2 harf).' : mode === 'duo' && p2.length < 2 ? '2. oyuncunun adını yaz.' : ''}</T> : null}
    </Screen>
  );
}
