// Bot: kartın "adil fiyatı" ile kişilik katsayısını çarpıp rastgele bir sapma ekleyerek değer biçer.
import { ROSTER_SIZE, ROUND_COUNT, type Action, type GameState, type Seat } from './engine.ts';

export type Personality = 'temkinli' | 'dengeli' | 'agresif';
export const PERSONALITIES: Record<Personality, { label: string; factor: number; reserve: number; description: string }> = {
  temkinli: { label: 'Temkinli', factor: 0.75, reserve: 1, description: 'Pazarlıkçı, ucuza kapatmaya bakar.' },
  dengeli: { label: 'Dengeli', factor: 1, reserve: 0.5, description: 'Kartın değerine göre teklif verir.' },
  agresif: { label: 'Agresif', factor: 1.3, reserve: 0, description: 'Fiyatı hızlı yükseltir, riske girer.' },
};

/** Adil fiyat (sunucudaki fairPrice ile aynı mantık): 0-100 puanı 1-8 TL aralığına çevirir. */
export const fairPrice = (score: number, min = 1, max = 8) => Math.round(min + (score / 100) * (max - min));

export function botAction(state: GameState, seat: Seat, cardScore: number, personality: Personality, rng: () => number = Math.random): Action {
  const p = state.pending;
  if (!p) throw new Error('Bot için bekleyen hamle yok.');
  const cfg = PERSONALITIES[personality];
  const me = state.players[seat];
  const fair = fairPrice(cardScore);
  const value = fair * cfg.factor * (1 + (rng() - 0.5) * 0.3);

  if (p.kind === 'auto') return { type: 'ack' };
  if (p.kind === 'choice') return { type: 'choice', pick: fair >= 3 || rng() < 0.4 ? 'take' : 'leave' };

  // Kalan boş slot başına en az birkaç TL ayırır (kişiliğe göre)
  const emptySlots = ROSTER_SIZE - me.roster.length;
  const reserve = Math.ceil(cfg.reserve * Math.max(0, emptySlots - 1));
  const roundsLeft = ROUND_COUNT - state.round;
  const urgency = roundsLeft <= emptySlots ? 1.5 : 1; // kadro eksikse daha istekli
  const ceiling = Math.max(1, Math.min(Math.floor(value * urgency), me.budget - reserve));

  if (!p.last) {
    return { type: 'bid', amount: Math.min(p.max, Math.max(p.min, Math.round(ceiling * 0.35))) };
  }
  if (!p.canRaise) return { type: 'pass' };
  let next = p.min;
  if (personality === 'agresif' && ceiling - next >= 3 && rng() < 0.3) next += 1;
  return next <= ceiling && next <= p.max ? { type: 'bid', amount: next } : { type: 'pass' };
}
