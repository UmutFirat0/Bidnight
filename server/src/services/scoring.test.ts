import test from 'node:test';
import assert from 'node:assert/strict';
import { criterionScore, decideWinner, fairPrice, relationHit, scoreRoster, type ScoreCard, type ScoreRelation } from './scoring.ts';

const mk = (id: number, group: string, faction: string, s1: number, s2: number): ScoreCard => ({
  id, name: `K${id}`, emoji: '🃏', group, faction, s1, s2,
});

test('karma ölçüt iki puanın ortalamasıdır', () => {
  const c = mk(1, 'A', 'X', 80, 60);
  assert.equal(criterionScore(c, 'c1'), 80);
  assert.equal(criterionScore(c, 'c2'), 60);
  assert.equal(criterionScore(c, 'karma'), 70);
});

test('adil fiyat 1-8 TL arasındadır', () => {
  assert.equal(fairPrice(0), 1);
  assert.equal(fairPrice(100), 8);
});

test('aynı bölgeden 3 kart: bonus (n-1) kat uygulanır', () => {
  const rel: ScoreRelation = { id: 1, field: 'faction', a: 'X', b: 'X', type: 'synergy', bonus: 3, title: 't', reason: 'r' };
  const cards = [mk(1, 'A', 'X', 50, 50), mk(2, 'B', 'X', 50, 50), mk(3, 'C', 'X', 50, 50), mk(4, 'D', 'Y', 50, 50)];
  assert.equal(relationHit(rel, cards, 3)?.multiplier, 2);
  assert.equal(relationHit(rel, cards.slice(0, 1), 3), null);
});

test('uyumsuzluk puanı düşürür, kart çifti kuralı çalışır', () => {
  const rel: ScoreRelation = { id: 2, field: 'card', a: '1', b: '2', type: 'conflict', bonus: 4, title: 'c', reason: '' };
  const cards = [mk(1, 'A', 'X', 50, 50), mk(2, 'B', 'Y', 50, 50)];
  const bd = scoreRoster(cards.map((card) => ({ card, paid: 3 })), 0, 'c1', [rel]);
  assert.equal(bd.effects[0].points, -4);
  assert.equal(bd.subtotals.effects, -4);
});

test('kelepir bonusu: bedava alınan kart en fazla +5', () => {
  const card = mk(1, 'A', 'X', 100, 100);
  const bd = scoreRoster([{ card, paid: 0 }], 0, 'c1', []);
  assert.equal(bd.cards[0].bargain, 5);
  const pahali = scoreRoster([{ card, paid: 20 }], 0, 'c1', []);
  assert.equal(pahali.cards[0].bargain, -5);
});

test('toplam = alt toplamların toplamı; çeşitlilik ve artan bütçe eklenir', () => {
  const cards = [mk(1, 'A', 'X', 80, 80), mk(2, 'B', 'Y', 60, 60)];
  const bd = scoreRoster(cards.map((card) => ({ card, paid: 4 })), 6, 'c1', []);
  const s = bd.subtotals;
  assert.equal(bd.total, Math.round((s.cards + s.bargain + s.effects + s.balance + s.leftover) * 10) / 10);
  assert.equal(bd.balance.distinct, 2);
  assert.equal(s.leftover, 3);
});

test('kazanan belirleme ve beraberlik', () => {
  assert.equal(decideWinner(50, 40), 1);
  assert.equal(decideWinner(40, 50), 2);
  assert.equal(decideWinner(45, 45.01), null);
});
