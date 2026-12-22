// Açık artırma motoru: saf (yan etkisiz) fonksiyonlar. Arayüzden ve veritabanından bağımsızdır, test edilebilir.
//
// Kurallar:
//  - Her oyuncu 20 TL ile başlar, kadro 5 kart, toplam 10 tur.
//  - Turu sırayla 1. ve 2. oyuncu başlatır. Açılış teklifi en az 1 TL'dir, her artış 1 TL'dir.
//  - Sıradaki oyuncu fiyatı yükseltir ya da "Alsın" der; "Alsın" denirse son teklifi veren kartı o fiyata alır.
//  - Bir oyuncunun parası biterse (veya kadrosu dolarsa) diğeri kartı 1 TL'ye alır ya da rakibe 0 TL'ye bırakır.
//  - İkisinin de parası bittiyse kart sistem tarafından sırayla, 0 TL'ye dağıtılır.

export type Seat = 1 | 2;
export const BUDGET = 20;
export const ROSTER_SIZE = 5;
export const ROUND_COUNT = 10;

export type Outcome = 'alsin' | 'alindi' | 'birakildi' | 'sistem';
export interface Bid {
  seat: Seat;
  amount: number;
}
export interface PlayerState {
  seat: Seat;
  name: string;
  isBot: boolean;
  budget: number;
  roster: { cardId: number; paid: number }[];
}
export interface RoundResult {
  index: number;
  cardId: number;
  starter: Seat;
  winner: Seat;
  price: number;
  outcome: Outcome;
  bids: Bid[];
}
export type Pending =
  | { kind: 'bid'; actor: Seat; min: number; max: number; canRaise: boolean; canPass: boolean; last: Bid | null }
  | { kind: 'choice'; actor: Seat; rival: Seat }
  | { kind: 'auto'; winner: Seat; price: number; outcome: Outcome; reason: string };

export interface GameState {
  players: Record<Seat, PlayerState>;
  cardOrder: number[];
  round: number;
  bids: Bid[];
  results: RoundResult[];
  pending: Pending | null;
  finished: boolean;
}
export type Action =
  | { type: 'bid'; amount: number }
  | { type: 'pass' }
  | { type: 'choice'; pick: 'take' | 'leave' }
  | { type: 'ack' };

export const other = (s: Seat): Seat => (s === 1 ? 2 : 1);
export const starterOf = (round: number): Seat => (round % 2 === 0 ? 1 : 2);
const canBid = (p: PlayerState) => p.roster.length < ROSTER_SIZE && p.budget >= 1;
const hasSlot = (p: PlayerState) => p.roster.length < ROSTER_SIZE;

export function newGame(names: [string, string], bots: [boolean, boolean], cardOrder: number[]): GameState {
  if (cardOrder.length < ROUND_COUNT) throw new Error(`En az ${ROUND_COUNT} kart gerekli.`);
  const mk = (seat: Seat, name: string, isBot: boolean): PlayerState => ({ seat, name, isBot, budget: BUDGET, roster: [] });
  const state: GameState = {
    players: { 1: mk(1, names[0], bots[0]), 2: mk(2, names[1], bots[1]) },
    cardOrder: cardOrder.slice(0, ROUND_COUNT),
    round: 0,
    bids: [],
    results: [],
    pending: null,
    finished: false,
  };
  state.pending = computePending(state);
  return state;
}

/** Turun başında, oyuncuların durumuna göre ne beklendiğini belirler. */
function computePending(s: GameState): Pending {
  const starter = starterOf(s.round);
  const p1 = s.players[1];
  const p2 = s.players[2];
  const ok1 = canBid(p1);
  const ok2 = canBid(p2);

  if (ok1 && ok2) {
    return { kind: 'bid', actor: starter, min: 1, max: s.players[starter].budget, canRaise: true, canPass: false, last: null };
  }
  if (ok1 !== ok2) {
    const active: Seat = ok1 ? 1 : 2;
    const rival = other(active);
    if (!hasSlot(s.players[rival])) {
      // Rakibin kadrosu dolu: kart zorunlu olarak aktif oyuncuya 1 TL'ye geçer
      return { kind: 'auto', winner: active, price: 1, outcome: 'alindi', reason: `${s.players[rival].name} kadrosunu tamamladı, kart ${s.players[active].name} oyuncusuna 1 TL'ye geçti.` };
    }
    return { kind: 'choice', actor: active, rival };
  }
  // İkisinin de teklif verme imkânı yok: sistem sırayla dağıtır
  const winner: Seat = hasSlot(s.players[starter]) ? starter : other(starter);
  return { kind: 'auto', winner, price: 0, outcome: 'sistem', reason: `İki oyuncunun da parası bitti. Kart sırayla ${s.players[winner].name} oyuncusuna 0 TL'ye verildi.` };
}

function settle(s: GameState, winner: Seat, price: number, outcome: Outcome): GameState {
  const cardId = s.cardOrder[s.round];
  s.players[winner].roster.push({ cardId, paid: price });
  s.players[winner].budget -= price;
  s.results.push({ index: s.round, cardId, starter: starterOf(s.round), winner, price, outcome, bids: s.bids });
  s.bids = [];
  s.round += 1;
  if (s.round >= ROUND_COUNT) {
    s.finished = true;
    s.pending = null;
  } else {
    s.pending = computePending(s);
  }
  return s;
}

export function applyAction(prev: GameState, action: Action): GameState {
  const s: GameState = structuredClone(prev);
  const p = s.pending;
  if (!p || s.finished) throw new Error('Bu anda yapılacak bir hamle yok.');

  if (p.kind === 'auto') {
    if (action.type !== 'ack') throw new Error('Önce otomatik dağıtım onaylanmalı.');
    return settle(s, p.winner, p.price, p.outcome);
  }
  if (p.kind === 'choice') {
    if (action.type !== 'choice') throw new Error('Al ya da bırak seçilmeli.');
    return action.pick === 'take' ? settle(s, p.actor, 1, 'alindi') : settle(s, p.rival, 0, 'birakildi');
  }
  // p.kind === 'bid'
  if (action.type === 'pass') {
    if (!p.canPass || !p.last) throw new Error('Açılış teklifinden önce "Alsın" denemez.');
    return settle(s, p.last.seat, p.last.amount, 'alsin');
  }
  if (action.type !== 'bid') throw new Error('Teklif ya da "Alsın" gerekli.');
  if (!p.canRaise) throw new Error('Bütçeniz fiyatı yükseltmeye yetmiyor, "Alsın" demelisiniz.');
  if (!Number.isInteger(action.amount) || action.amount < p.min || action.amount > p.max) {
    throw new Error(`Teklif ${p.min}-${p.max} TL arasında olmalı.`);
  }
  const bid: Bid = { seat: p.actor, amount: action.amount };
  s.bids.push(bid);
  const next = other(p.actor);
  const min = bid.amount + 1;
  const max = s.players[next].budget;
  s.pending = { kind: 'bid', actor: next, min, max, canRaise: min <= max, canPass: true, last: bid };
  return s;
}

/** Güncel puanlama için: her oyuncunun harcaması ve kadrosu. */
export const spent = (p: PlayerState) => BUDGET - p.budget;
