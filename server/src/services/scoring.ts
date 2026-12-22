// Puanlama servisi: saf fonksiyonlar (veritabanından bağımsız, test edilebilir).
// Toplam puan = kart puanları + kelepir bonusu + uyum/uyumsuzluk + çeşitlilik + artan bütçe

export type CriterionKey = 'c1' | 'c2' | 'karma';

export interface ScoreCard {
  id: number;
  name: string;
  emoji: string;
  group: string;
  faction: string;
  s1: number;
  s2: number;
}
export interface ScoreRelation {
  id: number;
  field: 'faction' | 'group' | 'card';
  a: string;
  b: string;
  type: 'synergy' | 'conflict';
  bonus: number;
  title: string;
  reason: string;
}
export interface ScoreRules {
  card_divisor: number;
  bargain_weight: number;
  balance_per_group: number;
  leftover_weight: number;
  fair_min: number;
  fair_max: number;
  synergy_cap: number;
}
export interface RosterEntry {
  card: ScoreCard;
  paid: number;
}
export interface CardLine {
  cardId: number;
  name: string;
  emoji: string;
  paid: number;
  fair: number;
  base: number;
  bargain: number;
}
export interface EffectLine {
  relationId: number;
  title: string;
  reason: string;
  type: 'synergy' | 'conflict';
  points: number;
  cardIds: number[];
}
export interface Breakdown {
  cards: CardLine[];
  effects: EffectLine[];
  balance: { distinct: number; points: number };
  leftover: { left: number; points: number };
  subtotals: { cards: number; bargain: number; effects: number; balance: number; leftover: number };
  total: number;
}

export const DEFAULT_RULES: ScoreRules = {
  card_divisor: 10,
  bargain_weight: 10,
  balance_per_group: 2,
  leftover_weight: 0.5,
  fair_min: 1,
  fair_max: 8,
  synergy_cap: 3,
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Seçilen ölçüte göre kartın 0-100 arası puanı. "karma" iki ölçütün ortalamasıdır. */
export function criterionScore(card: ScoreCard, key: CriterionKey): number {
  if (key === 'c1') return card.s1;
  if (key === 'c2') return card.s2;
  return (card.s1 + card.s2) / 2;
}

/** Kartın "adil" fiyatı: puan yükseldikçe 1 TL'den 8 TL'ye doğru artar. */
export function fairPrice(score: number, rules: ScoreRules = DEFAULT_RULES): number {
  return Math.round(rules.fair_min + (score / 100) * (rules.fair_max - rules.fair_min));
}

interface Hit {
  multiplier: number;
  cardIds: number[];
}

/** Bir ilişki kuralının kadroda kaç kez tetiklendiğini bulur. */
export function relationHit(rel: ScoreRelation, cards: ScoreCard[], cap: number): Hit | null {
  if (rel.field === 'card') {
    const a = cards.find((c) => String(c.id) === rel.a);
    const b = cards.find((c) => String(c.id) === rel.b);
    return a && b ? { multiplier: 1, cardIds: [a.id, b.id] } : null;
  }
  const tag = (c: ScoreCard) => (rel.field === 'faction' ? c.faction : c.group);
  const withA = cards.filter((c) => tag(c) === rel.a);
  if (rel.a === rel.b) {
    // Aynı etiketten en az 2 kart: her ek kart için bir kez (üst sınırlı)
    return withA.length >= 2 ? { multiplier: Math.min(withA.length - 1, cap), cardIds: withA.map((c) => c.id) } : null;
  }
  const withB = cards.filter((c) => tag(c) === rel.b);
  return withA.length >= 1 && withB.length >= 1
    ? { multiplier: 1, cardIds: [...withA, ...withB].map((c) => c.id) }
    : null;
}

export function scoreRoster(
  roster: RosterEntry[],
  budgetLeft: number,
  criterion: CriterionKey,
  relations: ScoreRelation[],
  rules: ScoreRules = DEFAULT_RULES,
): Breakdown {
  const cards: CardLine[] = roster.map(({ card, paid }) => {
    const score = criterionScore(card, criterion);
    const fair = fairPrice(score, rules);
    const pct = clamp((fair - paid) / fair, -0.5, 0.5);
    return {
      cardId: card.id,
      name: card.name,
      emoji: card.emoji,
      paid,
      fair,
      base: round1(score / rules.card_divisor),
      bargain: round1(pct * rules.bargain_weight),
    };
  });

  const only = roster.map((r) => r.card);
  const effects: EffectLine[] = [];
  for (const rel of relations) {
    const hit = relationHit(rel, only, rules.synergy_cap);
    if (!hit) continue;
    const sign = rel.type === 'synergy' ? 1 : -1;
    effects.push({
      relationId: rel.id,
      title: rel.title,
      reason: rel.reason,
      type: rel.type,
      points: sign * rel.bonus * hit.multiplier,
      cardIds: hit.cardIds,
    });
  }

  const distinct = new Set(only.map((c) => c.group)).size;
  const balancePoints = round1(distinct * rules.balance_per_group);
  const leftoverPoints = round1(budgetLeft * rules.leftover_weight);

  const subtotals = {
    cards: round1(cards.reduce((s, c) => s + c.base, 0)),
    bargain: round1(cards.reduce((s, c) => s + c.bargain, 0)),
    effects: round1(effects.reduce((s, e) => s + e.points, 0)),
    balance: balancePoints,
    leftover: leftoverPoints,
  };
  const total = round1(subtotals.cards + subtotals.bargain + subtotals.effects + subtotals.balance + subtotals.leftover);
  return {
    cards,
    effects,
    balance: { distinct, points: balancePoints },
    leftover: { left: budgetLeft, points: leftoverPoints },
    subtotals,
    total,
  };
}

/** Kazanan koltuğu: eşitlikte null (berabere). */
export function decideWinner(score1: number, score2: number): 1 | 2 | null {
  if (Math.abs(score1 - score2) < 0.05) return null;
  return score1 > score2 ? 1 : 2;
}
