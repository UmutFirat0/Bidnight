// Maç kaydetme, yeniden okuma ve takas hesapları (iş mantığı katmanı)
import { db } from '../db.ts';
import { HttpError } from '../middleware/auth.ts';
import { getCardsByIds, getDeck, getRelations, getRules, toCardDto, toScoreCard } from './repo.ts';
import { decideWinner, scoreRoster, type Breakdown, type CriterionKey, type RosterEntry } from './scoring.ts';

export const BUDGET = 20;
export const ROSTER_SIZE = 5;
export const ROUND_COUNT = 10;

type Seat = 1 | 2;
type Outcome = 'alsin' | 'alindi' | 'birakildi' | 'sistem';

export interface RoundInput {
  cardId: number;
  starterSeat: Seat;
  winnerSeat: Seat;
  price: number;
  outcome: Outcome;
  bids?: { seat: Seat; amount: number }[];
}
export interface MatchInput {
  deckId: number;
  mode: 'bot' | 'duo';
  criterionKey: CriterionKey;
  blind: boolean;
  swapLimit: number;
  botPersonality?: string | null;
  players: { seat: Seat; name: string; isBot: boolean }[];
  rounds: RoundInput[];
}

const isSeat = (v: unknown): v is Seat => v === 1 || v === 2;
const isInt = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

/** Gelen maç kaydını doğrular (istemciye güvenmeyiz: kurallar sunucuda da denetlenir). */
export function validateMatch(input: MatchInput): void {
  const deck = getDeck(Number(input.deckId));
  if (!deck || !deck.active) throw new HttpError(400, 'Geçersiz koleksiyon.');
  if (!['bot', 'duo'].includes(input.mode)) throw new HttpError(400, 'Geçersiz oyun modu.');
  if (!['c1', 'c2', 'karma'].includes(input.criterionKey)) throw new HttpError(400, 'Geçersiz ölçüt.');
  if (!isInt(input.swapLimit, 0, 2)) throw new HttpError(400, 'Takas hakkı 0-2 arasında olmalı.');
  if (!Array.isArray(input.players) || input.players.length !== 2) throw new HttpError(400, 'İki oyuncu gerekli.');
  if (!Array.isArray(input.rounds) || input.rounds.length !== ROUND_COUNT) throw new HttpError(400, `${ROUND_COUNT} tur gerekli.`);

  const ids = input.rounds.map((r) => Number(r.cardId));
  if (new Set(ids).size !== ids.length) throw new HttpError(400, 'Aynı kart iki kez kullanılamaz.');
  const cards = getCardsByIds(ids);
  if (cards.length !== ids.length || cards.some((c) => (db.prepare('SELECT deck_id FROM cards WHERE id = ?').get(c.id) as { deck_id: number }).deck_id !== deck.id)) {
    throw new HttpError(400, 'Kartlar bu koleksiyona ait değil.');
  }

  const spent: Record<Seat, number> = { 1: 0, 2: 0 };
  const count: Record<Seat, number> = { 1: 0, 2: 0 };
  input.rounds.forEach((r, i) => {
    if (!isSeat(r.starterSeat) || !isSeat(r.winnerSeat)) throw new HttpError(400, 'Geçersiz koltuk.');
    if (r.starterSeat !== (i % 2 === 0 ? 1 : 2)) throw new HttpError(400, 'Tur başlatma sırası hatalı.');
    if (!isInt(r.price, 0, BUDGET)) throw new HttpError(400, 'Geçersiz fiyat.');
    if (!['alsin', 'alindi', 'birakildi', 'sistem'].includes(r.outcome)) throw new HttpError(400, 'Geçersiz sonuç türü.');
    if (r.outcome === 'alsin' && r.price < 1) throw new HttpError(400, 'Teklif en az 1 TL olmalı.');
    if (r.outcome === 'alindi' && r.price !== 1) throw new HttpError(400, 'Devredilen kart 1 TL’dir.');
    if ((r.outcome === 'birakildi' || r.outcome === 'sistem') && r.price > 1) throw new HttpError(400, 'Bu turda fiyat en fazla 1 TL olabilir.');
    spent[r.winnerSeat] += r.price;
    count[r.winnerSeat] += 1;
  });
  for (const s of [1, 2] as Seat[]) {
    if (spent[s] > BUDGET) throw new HttpError(400, `Oyuncu ${s} bütçeyi aştı.`);
    if (count[s] !== ROSTER_SIZE) throw new HttpError(400, `Her oyuncunun kadrosu ${ROSTER_SIZE} kart olmalı.`);
  }
}

function rosterFromRows(rows: { card_id: number; seat: Seat; paid: number }[], deckCards: Map<number, ReturnType<typeof toScoreCard>>) {
  const out: Record<Seat, RosterEntry[]> = { 1: [], 2: [] };
  for (const r of rows) out[r.seat].push({ card: deckCards.get(r.card_id)!, paid: r.paid });
  return out;
}

/** Maçı kaydeder, puanlar ve (giriş yapılmışsa) keşifleri işler. Yeni maç kimliğini döner. */
export function createMatch(input: MatchInput, userId: number | null): { id: number; newDiscoveries: number[] } {
  validateMatch(input);
  const cards = new Map(getCardsByIds(input.rounds.map((r) => r.cardId)).map((c) => [c.id, toScoreCard(c)]));
  const relations = getRelations(input.deckId);
  const rules = getRules();

  const rosters: Record<Seat, RosterEntry[]> = { 1: [], 2: [] };
  const spent: Record<Seat, number> = { 1: 0, 2: 0 };
  for (const r of input.rounds) {
    rosters[r.winnerSeat].push({ card: cards.get(r.cardId)!, paid: r.price });
    spent[r.winnerSeat] += r.price;
  }
  const bd: Record<Seat, Breakdown> = {
    1: scoreRoster(rosters[1], BUDGET - spent[1], input.criterionKey, relations, rules),
    2: scoreRoster(rosters[2], BUDGET - spent[2], input.criterionKey, relations, rules),
  };
  const winner = decideWinner(bd[1].total, bd[2].total);

  const newDiscoveries: number[] = [];
  const id = db.transaction(() => {
    const m = db
      .prepare(
        `INSERT INTO matches (deck_id, owner_user_id, mode, criterion_key, blind, swap_limit, bot_personality, winner_seat)
         VALUES (?,?,?,?,?,?,?,?)`,
      )
      .run(input.deckId, userId, input.mode, input.criterionKey, input.blind ? 1 : 0, input.swapLimit, input.botPersonality ?? null, winner);
    const matchId = Number(m.lastInsertRowid);

    const insPlayer = db.prepare(
      `INSERT INTO match_players (match_id, seat, user_id, display_name, is_bot, budget_left, total_score, breakdown)
       VALUES (?,?,?,?,?,?,?,?)`,
    );
    for (const p of input.players) {
      const name = String(p.name ?? '').trim().slice(0, 24) || `Oyuncu ${p.seat}`;
      insPlayer.run(matchId, p.seat, p.seat === 1 ? userId : null, name, p.isBot ? 1 : 0, BUDGET - spent[p.seat], bd[p.seat].total, JSON.stringify(bd[p.seat]));
    }

    const insRound = db.prepare(
      'INSERT INTO rounds (match_id, round_no, card_id, starter_seat, winner_seat, price, outcome) VALUES (?,?,?,?,?,?,?)',
    );
    const insBid = db.prepare('INSERT INTO bids (round_id, bid_no, seat, amount) VALUES (?,?,?,?)');
    input.rounds.forEach((r, i) => {
      const rr = insRound.run(matchId, i + 1, r.cardId, r.starterSeat, r.winnerSeat, r.price, r.outcome);
      (r.bids ?? []).slice(0, 40).forEach((b, j) => {
        if (isSeat(b.seat) && isInt(b.amount, 1, BUDGET)) insBid.run(rr.lastInsertRowid, j + 1, b.seat, b.amount);
      });
    });

    if (userId) recordDiscoveries(userId, matchId, [...bd[1].effects, ...bd[2].effects].map((e) => e.relationId), newDiscoveries);
    return matchId;
  })();
  return { id, newDiscoveries };
}

function recordDiscoveries(userId: number, matchId: number, relationIds: number[], newOnes: number[]): void {
  const has = db.prepare('SELECT 1 FROM discoveries WHERE user_id = ? AND relation_id = ?');
  const ins = db.prepare('INSERT INTO discoveries (user_id, relation_id, match_id) VALUES (?,?,?)');
  for (const rid of new Set(relationIds)) {
    if (!has.get(userId, rid)) {
      ins.run(userId, rid, matchId);
      newOnes.push(rid);
    }
  }
}

/** Maçın güncel kadroları: turlardaki sonuçlar + yapılan takaslar. */
function currentRosters(matchId: number, deckCards: Map<number, ReturnType<typeof toScoreCard>>) {
  const rows = db.prepare('SELECT card_id, winner_seat AS seat, price AS paid FROM rounds WHERE match_id = ? ORDER BY round_no').all(matchId) as {
    card_id: number; seat: Seat; paid: number;
  }[];
  const swaps = db.prepare('SELECT taker_seat, card_in, card_out FROM swaps WHERE match_id = ? ORDER BY id').all(matchId) as {
    taker_seat: Seat; card_in: number; card_out: number;
  }[];
  for (const s of swaps) {
    const other: Seat = s.taker_seat === 1 ? 2 : 1;
    const inRow = rows.find((r) => r.card_id === s.card_in);
    const outRow = rows.find((r) => r.card_id === s.card_out);
    if (inRow && outRow) {
      inRow.seat = s.taker_seat;
      outRow.seat = other;
    }
  }
  return rosterFromRows(rows, deckCards);
}

export function performSwap(matchId: number, takeCardId: number, giveCardId: number): void {
  const m = db.prepare('SELECT deck_id, criterion_key, swap_limit, swaps_used, winner_seat FROM matches WHERE id = ?').get(matchId) as
    | { deck_id: number; criterion_key: CriterionKey; swap_limit: number; swaps_used: number; winner_seat: Seat | null }
    | undefined;
  if (!m) throw new HttpError(404, 'Maç bulunamadı.');
  if (m.winner_seat === null) throw new HttpError(400, 'Maç berabere bitti, takas yapılamaz.');
  if (m.swaps_used >= m.swap_limit) throw new HttpError(400, 'Takas hakkınız kalmadı.');

  const loser: Seat = m.winner_seat === 1 ? 2 : 1;
  const ids = (db.prepare('SELECT card_id FROM rounds WHERE match_id = ?').all(matchId) as { card_id: number }[]).map((r) => r.card_id);
  const deckCards = new Map(getCardsByIds(ids).map((c) => [c.id, toScoreCard(c)]));
  const before = currentRosters(matchId, deckCards);
  if (!before[m.winner_seat].some((e) => e.card.id === takeCardId)) throw new HttpError(400, 'Alınacak kart kazananın kadrosunda değil.');
  if (!before[loser].some((e) => e.card.id === giveCardId)) throw new HttpError(400, 'Verilecek kart sizin kadronuzda değil.');

  const relations = getRelations(m.deck_id);
  const rules = getRules();
  db.transaction(() => {
    db.prepare('INSERT INTO swaps (match_id, taker_seat, card_in, card_out) VALUES (?,?,?,?)').run(matchId, loser, takeCardId, giveCardId);
    const after = currentRosters(matchId, deckCards);
    const left = db.prepare('SELECT seat, budget_left FROM match_players WHERE match_id = ?').all(matchId) as { seat: Seat; budget_left: number }[];
    const bd: Record<Seat, Breakdown> = {
      1: scoreRoster(after[1], left.find((l) => l.seat === 1)!.budget_left, m.criterion_key, relations, rules),
      2: scoreRoster(after[2], left.find((l) => l.seat === 2)!.budget_left, m.criterion_key, relations, rules),
    };
    const upd = db.prepare('UPDATE match_players SET rematch_score = ?, rematch_breakdown = ? WHERE match_id = ? AND seat = ?');
    upd.run(bd[1].total, JSON.stringify(bd[1]), matchId, 1);
    upd.run(bd[2].total, JSON.stringify(bd[2]), matchId, 2);
    db.prepare('UPDATE matches SET swaps_used = swaps_used + 1, rematch_winner_seat = ? WHERE id = ?').run(decideWinner(bd[1].total, bd[2].total), matchId);

    const owner = db.prepare('SELECT owner_user_id FROM matches WHERE id = ?').get(matchId) as { owner_user_id: number | null };
    if (owner.owner_user_id) recordDiscoveries(owner.owner_user_id, matchId, [...bd[1].effects, ...bd[2].effects].map((e) => e.relationId), []);
  })();
}

export function loadMatch(matchId: number) {
  const m = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId) as Record<string, any> | undefined;
  if (!m) return undefined;
  const deck = getDeck(m.deck_id)!;
  const players = db.prepare('SELECT * FROM match_players WHERE match_id = ? ORDER BY seat').all(matchId) as Record<string, any>[];
  const rounds = db.prepare('SELECT * FROM rounds WHERE match_id = ? ORDER BY round_no').all(matchId) as Record<string, any>[];
  const cardRows = getCardsByIds(rounds.map((r) => r.card_id));
  const cardMap = new Map(cardRows.map((c) => [c.id, c]));
  const scoreCards = new Map(cardRows.map((c) => [c.id, toScoreCard(c)]));
  const rosters = currentRosters(matchId, scoreCards);
  const swaps = db.prepare('SELECT taker_seat, card_in, card_out FROM swaps WHERE match_id = ? ORDER BY id').all(matchId) as Record<string, any>[];
  const dto = (id: number) => {
    const c = toCardDto(cardMap.get(id)!);
    return { id: c.id, name: c.name, emoji: c.emoji, imageRef: c.imageRef, group: c.group, faction: c.faction, s1: c.s1, s2: c.s2 };
  };
  const paidOf = new Map(rounds.map((r) => [r.card_id, r.price as number]));

  return {
    id: m.id,
    deck: { id: deck.id, name: deck.name, emoji: deck.emoji, imageKind: deck.imageKind, groupLabel: deck.groupLabel, factionLabel: deck.factionLabel, criteria: deck.criteria },
    mode: m.mode, criterionKey: m.criterion_key, blind: !!m.blind, swapLimit: m.swap_limit, swapsUsed: m.swaps_used,
    botPersonality: m.bot_personality, winnerSeat: m.winner_seat, rematchWinnerSeat: m.rematch_winner_seat, createdAt: m.created_at,
    players: players.map((p) => ({
      seat: p.seat, name: p.display_name, isBot: !!p.is_bot, userId: p.user_id, budgetLeft: p.budget_left,
      score: p.total_score, breakdown: JSON.parse(p.breakdown) as Breakdown,
      rematchScore: p.rematch_score, rematchBreakdown: p.rematch_breakdown ? (JSON.parse(p.rematch_breakdown) as Breakdown) : null,
      roster: (rosters[p.seat as Seat] ?? []).map((e) => ({ ...dto(e.card.id), paid: paidOf.get(e.card.id) ?? e.paid })),
    })),
    rounds: rounds.map((r) => ({
      roundNo: r.round_no, card: dto(r.card_id), starterSeat: r.starter_seat, winnerSeat: r.winner_seat, price: r.price, outcome: r.outcome,
    })),
    swaps: swaps.map((s) => ({ takerSeat: s.taker_seat, cardIn: dto(s.card_in), cardOut: dto(s.card_out) })),
  };
}
