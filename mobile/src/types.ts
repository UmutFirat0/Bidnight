// Sunucu ile paylaşılan veri tipleri (API cevapları)
export type CriterionKey = 'c1' | 'c2' | 'karma';
export type ImageKind = 'emoji' | 'ddragon' | 'steam';

export interface User { id: number; username: string; role: 'user' | 'admin'; theme: string; palette: number }
export interface Criterion { key: 'c1' | 'c2'; name: string }
export interface DeckSummary {
  id: number; slug: string; name: string; emoji: string; description: string; imageKind: ImageKind;
  groupLabel: string; factionLabel: string; cardCount: number; relationCount: number; criteria: Criterion[];
}
export interface Category { id: number; name: string; emoji: string; description: string; decks: DeckSummary[] }
export interface Card {
  id: number; name: string; emoji: string; imageRef: string | null; group: string; faction: string; s1: number; s2: number; active?: boolean;
}
export interface DeckDetail {
  id: number; name: string; emoji: string; imageKind: ImageKind; groupLabel: string; factionLabel: string; criteria: Criterion[];
}

export interface CardLine { cardId: number; name: string; emoji: string; paid: number; fair: number; base: number; bargain: number }
export interface EffectLine { relationId: number; title: string; reason: string; type: 'synergy' | 'conflict'; points: number; cardIds: number[] }
export interface Breakdown {
  cards: CardLine[]; effects: EffectLine[];
  balance: { distinct: number; points: number }; leftover: { left: number; points: number };
  subtotals: { cards: number; bargain: number; effects: number; balance: number; leftover: number };
  total: number;
}
export interface MatchPlayer {
  seat: 1 | 2; name: string; isBot: boolean; userId: number | null; budgetLeft: number; score: number; breakdown: Breakdown;
  rematchScore: number | null; rematchBreakdown: Breakdown | null; roster: (Card & { paid: number })[];
}
export interface Match {
  id: number;
  deck: DeckDetail;
  mode: 'bot' | 'duo'; criterionKey: CriterionKey; blind: boolean; swapLimit: number; swapsUsed: number;
  botPersonality: string | null; winnerSeat: 1 | 2 | null; rematchWinnerSeat: 1 | 2 | null; createdAt: string;
  players: MatchPlayer[];
  rounds: { roundNo: number; card: Card; starterSeat: 1 | 2; winnerSeat: 1 | 2; price: number; outcome: string }[];
  swaps: { takerSeat: 1 | 2; cardIn: Card; cardOut: Card }[];
}
export interface MatchSummary {
  id: number; createdAt: string; mode: string; criterionKey: string; winnerSeat: 1 | 2 | null;
  deckName: string; deckEmoji: string; name1: string; score1: number; name2: string; score2: number;
}
export interface DiscoveryItem {
  id: number; discovered: boolean; type?: 'synergy' | 'conflict'; bonus?: number; title?: string; reason?: string; members?: string[]; discoveredAt?: string;
}
export interface DiscoveryDeck { id: number; name: string; emoji: string; total: number; found: number; items: DiscoveryItem[] }
