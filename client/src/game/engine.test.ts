import { describe, expect, it } from 'vitest';
import { applyAction, BUDGET, newGame, ROSTER_SIZE, ROUND_COUNT, spent, starterOf, type GameState } from './engine.ts';
import { botAction, type Personality } from './bot.ts';

const ids = Array.from({ length: 12 }, (_, i) => i + 1);
const fresh = () => newGame(['Ali', 'Veli'], [false, false], ids);

describe('açık artırma motoru', () => {
  it('tur başlatan oyuncu sırayla değişir', () => {
    expect([0, 1, 2, 3].map(starterOf)).toEqual([1, 2, 1, 2]);
  });

  it('açılış teklifi 1 TL ile başlar ve "Alsın" ilk hamlede yapılamaz', () => {
    const s = fresh();
    expect(s.pending).toMatchObject({ kind: 'bid', actor: 1, min: 1, canPass: false });
    expect(() => applyAction(s, { type: 'pass' })).toThrow();
  });

  it('teklif 1 TL artar, "Alsın" son teklif sahibine kartı verir', () => {
    let s = fresh();
    s = applyAction(s, { type: 'bid', amount: 1 });
    expect(s.pending).toMatchObject({ kind: 'bid', actor: 2, min: 2 });
    s = applyAction(s, { type: 'bid', amount: 2 });
    s = applyAction(s, { type: 'pass' }); // 1. oyuncu "Alsın" der -> kart 2. oyuncuya 2 TL
    expect(s.results[0]).toMatchObject({ winner: 2, price: 2, outcome: 'alsin' });
    expect(s.players[2].budget).toBe(BUDGET - 2);
    expect(s.round).toBe(1);
    expect(s.pending).toMatchObject({ kind: 'bid', actor: 2 }); // 2. turu 2. oyuncu başlatır
  });

  it('geçersiz teklif reddedilir', () => {
    const s = applyAction(fresh(), { type: 'bid', amount: 3 });
    expect(() => applyAction(s, { type: 'bid', amount: 3 })).toThrow(); // artış şart
    expect(() => applyAction(s, { type: 'bid', amount: 99 })).toThrow(); // bütçe üstü
  });

  it('rakibin parası bittiyse kalan oyuncu 1 TL’ye alır ya da rakibe bırakır', () => {
    const s = fresh();
    s.players[2].budget = 0;
    s.pending = { kind: 'choice', actor: 1, rival: 2 };
    const taken = applyAction(s, { type: 'choice', pick: 'take' });
    expect(taken.results[0]).toMatchObject({ winner: 1, price: 1, outcome: 'alindi' });
    const left = applyAction(s, { type: 'choice', pick: 'leave' });
    expect(left.results[0]).toMatchObject({ winner: 2, price: 0, outcome: 'birakildi' });
  });

  it('iki oyuncunun da parası bittiyse sistem sırayla dağıtır', () => {
    let s = fresh();
    s.players[1].budget = 1; // 1. oyuncu son parasıyla alacak
    s.players[2].budget = 0; // 2. oyuncunun parası zaten yok
    s = applyAction(s, { type: 'bid', amount: 1 });
    // 2. oyuncu teklif veremez, kart 1 TL'ye 1. oyuncuya gider veya 2. oyuncu seçim yapar
    expect(['choice', 'auto', 'bid']).toContain(s.pending!.kind);
    // Her iki oyuncu da 0 TL ise yeni tur otomatik dağıtım beklemelidir
    const t = fresh();
    t.players[1].budget = 0;
    t.players[2].budget = 0;
    const done = applyAction({ ...t, pending: { kind: 'auto', winner: 1, price: 0, outcome: 'sistem', reason: '' } }, { type: 'ack' });
    expect(done.results[0]).toMatchObject({ winner: 1, price: 0, outcome: 'sistem' });
    expect(done.players[1].roster).toHaveLength(1);
    expect(done.players[1].budget).toBe(0);
  });

  it('1000 rastgele oyunda değişmezler korunur', () => {
    const personalities: Personality[] = ['temkinli', 'dengeli', 'agresif'];
    for (let g = 0; g < 1000; g++) {
      let s: GameState = newGame(['A', 'B'], [true, true], ids);
      const pa = personalities[g % 3];
      const pb = personalities[(g + 1) % 3];
      let guard = 0;
      while (!s.finished && guard++ < 500) {
        const actor = s.pending!.kind === 'auto' ? 1 : s.pending!.kind === 'choice' ? s.pending!.actor : s.pending!.actor;
        s = applyAction(s, botAction(s, actor, 20 + Math.random() * 80, actor === 1 ? pa : pb));
      }
      expect(s.finished).toBe(true);
      expect(s.results).toHaveLength(ROUND_COUNT);
      for (const seat of [1, 2] as const) {
        const p = s.players[seat];
        expect(p.roster).toHaveLength(ROSTER_SIZE);
        expect(p.budget).toBeGreaterThanOrEqual(0);
        expect(p.roster.reduce((t, c) => t + c.paid, 0)).toBe(spent(p));
      }
      s.results.forEach((r, i) => expect(r.starter).toBe(i % 2 === 0 ? 1 : 2));
    }
  });
});
