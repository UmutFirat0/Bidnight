import CardImage from './CardImage.tsx';
import type { Card, DeckDetail, CriterionKey } from '../types.ts';

interface Props {
  card: Card;
  deck: DeckDetail;
  criterion: CriterionKey;
  hideScores?: boolean;
  large?: boolean;
  animate?: boolean;
}

/** Açık artırmaya çıkan kartın büyük görünümü: resim, ad, etiketler ve ölçüt puanları. */
export default function CardView({ card, deck, criterion, hideScores, large, animate }: Props) {
  const [c1, c2] = deck.criteria;
  return (
    <article className={`tcard ${large ? 'large' : ''} ${animate ? 'card-enter' : ''}`} aria-label={card.name}>
      <div className="art"><CardImage card={card} kind={deck.imageKind} /></div>
      <div className="name">{card.name}</div>
      <div className="tags">
        {card.group && <span className="badge">{deck.groupLabel}: {card.group}</span>}
        {card.faction && <span className="badge accent">{deck.factionLabel}: {card.faction}</span>}
      </div>
      {hideScores ? (
        <div className="hidden-scores">🕶️ Kör mod: puanlar gizli, sezgilerine güven!</div>
      ) : (
        <div className="stack" style={{ gap: '0.35rem' }}>
          <ScoreBar label={c1.name} value={card.s1} dim={criterion === 'c2'} />
          <ScoreBar label={c2.name} value={card.s2} dim={criterion === 'c1'} />
        </div>
      )}
    </article>
  );
}

function ScoreBar({ label, value, dim }: { label: string; value: number; dim: boolean }) {
  return (
    <div className={`bar ${dim ? 'dim' : ''}`}>
      <span>{label}</span>
      <span className="track"><span style={{ width: `${value}%` }} /></span>
      <b>{value}</b>
    </div>
  );
}

/** Kadro listesindeki küçük satır. */
export function MiniCard({ card, kind, paid, isNew }: { card: Pick<Card, 'emoji' | 'imageRef' | 'name'>; kind: DeckDetail['imageKind']; paid?: number; isNew?: boolean }) {
  return (
    <div className={`mini ${isNew ? 'new' : ''}`}>
      <span className="ico"><CardImage card={card} kind={kind} /></span>
      <span className="nm" title={card.name}>{card.name}</span>
      {paid !== undefined && <span className="price-tag">{paid} TL</span>}
    </div>
  );
}
