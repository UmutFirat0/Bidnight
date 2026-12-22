import { useEffect, useState } from 'react';
import { imageCandidates, useDdVersion, useValorant } from '../services/images.ts';
import type { Card, ImageKind } from '../types.ts';

/** Önce yerel kopya, sonra CDN; hiçbiri yüklenemezse emoji gösterilir (oyun asla bozulmaz). */
export default function CardImage({ card, kind }: { card: Pick<Card, 'emoji' | 'imageRef' | 'name'>; kind: ImageKind }) {
  const version = useDdVersion(kind === 'ddragon');
  const valo = useValorant(!!card.imageRef?.startsWith('valo:'));
  const list = imageCandidates(kind, card.imageRef, version, card.emoji, valo);
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [card.imageRef, kind]);
  const src = list[idx];
  if (!src) return <span className="emoji-art" role="img" aria-label={card.name}>{card.emoji}</span>;
  return <img className={kind === 'steam' ? '' : 'contain'} src={src} alt={card.name} loading="lazy" onError={() => setIdx((i) => i + 1)} />;
}
