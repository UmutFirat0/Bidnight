// Kart görünümleri: açık artırmadaki büyük kart ve kadro listesindeki küçük satır.
import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useAuth } from '../context/Auth';
import { imageCandidates, useDdVersion, useValorant } from '../lib/images';
import type { Card, CriterionKey, DeckDetail, ImageKind } from '../types';
import { Badge, ProgressBar, Row, T, space } from './ui';

/** Önce CDN resmi, yüklenemezse emoji (oyun asla bozulmaz). */
export function CardImage({ card, kind, size, wide }: { card: Pick<Card, 'emoji' | 'imageRef'>; kind: ImageKind; size: number; wide?: boolean }) {
  const version = useDdVersion(kind === 'ddragon');
  const valo = useValorant(!!card.imageRef?.startsWith('valo:'));
  const list = imageCandidates(kind, card.imageRef, version, card.emoji, valo);
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [card.imageRef, kind]);
  const src = list[idx];
  if (!src) return <Text style={{ fontSize: size * 0.7 }}>{card.emoji}</Text>;
  return <Image source={{ uri: src }} onError={() => setIdx((i) => i + 1)} resizeMode={kind === 'steam' ? 'cover' : 'contain'} style={{ width: wide ? size * 2.1 : size, height: size, borderRadius: 8 }} />;
}

export function CardView({ card, deck, criterion, hideScores }: { card: Card; deck: DeckDetail; criterion: CriterionKey; hideScores?: boolean }) {
  const { colors } = useAuth();
  const [c1, c2] = deck.criteria;
  return (
    <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: space.lg, gap: space.sm }}>
      <View style={{ height: 130, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2, borderRadius: 12 }}>
        <CardImage card={card} kind={deck.imageKind} size={deck.imageKind === 'steam' ? 110 : 100} wide={deck.imageKind === 'steam'} />
      </View>
      <T v="h2">{card.name}</T>
      <Row>
        {card.group ? <Badge label={`${deck.groupLabel}: ${card.group}`} /> : null}
        {card.faction ? <Badge tone="accent" label={`${deck.factionLabel}: ${card.faction}`} /> : null}
      </Row>
      {hideScores ? (
        <T v="muted">🕶️ Kör mod: puanlar gizli, sezgilerine güven!</T>
      ) : (
        <View style={{ gap: space.sm }}>
          <ScoreBar label={c1.name} value={card.s1} dim={criterion === 'c2'} />
          <ScoreBar label={c2.name} value={card.s2} dim={criterion === 'c1'} />
        </View>
      )}
    </View>
  );
}

function ScoreBar({ label, value, dim }: { label: string; value: number; dim: boolean }) {
  return (
    <View style={{ opacity: dim ? 0.45 : 1, gap: 2 }}>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        <T v="muted">{label}</T>
        <T bold>{value}</T>
      </Row>
      <ProgressBar value={value} />
    </View>
  );
}

/** Kadro listesindeki küçük satır. */
export function MiniCard({ card, kind, paid, isNew }: { card: Pick<Card, 'emoji' | 'imageRef' | 'name'>; kind: DeckDetail['imageKind']; paid?: number; isNew?: boolean }) {
  const { colors } = useAuth();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.surface2, borderColor: isNew ? colors.good : colors.border, borderWidth: 1, borderRadius: 10, padding: 6 }}>
      <View style={{ width: 32, alignItems: 'center' }}><CardImage card={card} kind={kind} size={28} /></View>
      <Text numberOfLines={1} style={{ flex: 1, color: colors.text, fontWeight: '600', fontSize: 13 }}>{card.name}</Text>
      {paid !== undefined && <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }}>{paid} TL</Text>}
    </View>
  );
}
