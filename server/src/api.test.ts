// API duman testi: bellek içi veritabanıyla uçtan uca (kayıt → maç → takas → keşif → admin)
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';

process.env.DB_FILE = ':memory:';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-icin-yeterince-uzun-anahtar';

let server: Server;
let base = '';
const call = async (method: string, url: string, body?: unknown, token?: string) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: (await res.json()) as any };
};

before(async () => {
  const { app } = await import('./index.ts');
  await new Promise<void>((ok) => {
    server = app.listen(0, () => ok());
  });
  base = `http://localhost:${(server.address() as { port: number }).port}`;
});
after(() => server.close());

function buildMatch(deckId: number, cardIds: number[]) {
  // 10 tur: tek turlarda 1. oyuncu, çift turlarda 2. oyuncu kartı alır; fiyatlar 1-4 TL
  return {
    deckId, mode: 'bot', criterionKey: 'karma', blind: false, swapLimit: 1, botPersonality: 'dengeli',
    players: [{ seat: 1, name: 'Ali', isBot: false }, { seat: 2, name: 'Bot', isBot: true }],
    rounds: cardIds.slice(0, 10).map((cardId, i) => ({
      cardId, starterSeat: i % 2 === 0 ? 1 : 2, winnerSeat: i % 2 === 0 ? 1 : 2, price: 1 + (i % 4), outcome: 'alsin',
      bids: [{ seat: i % 2 === 0 ? 1 : 2, amount: 1 + (i % 4) }],
    })),
  };
}

test('kayıt, ilk kullanıcı yönetici, giriş', async () => {
  const a = await call('POST', '/api/auth/register', { username: 'yonetici', password: 'sifre123' });
  assert.equal(a.status, 201);
  assert.equal(a.data.user.role, 'admin');
  const b = await call('POST', '/api/auth/register', { username: 'oyuncu1', password: 'sifre123' });
  assert.equal(b.data.user.role, 'user');
  assert.equal((await call('POST', '/api/auth/register', { username: 'oyuncu1', password: 'sifre123' })).status, 409);
  assert.equal((await call('POST', '/api/auth/login', { username: 'oyuncu1', password: 'yanlis' })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { username: 'oyuncu1', password: 'sifre123' })).status, 200);
});

test('katalog 4 koleksiyon ve yeterli kart içerir', async () => {
  const { data } = await call('GET', '/api/catalog');
  const decks = data.categories.flatMap((c: any) => c.decks);
  assert.equal(decks.length, 15);
  for (const d of decks) assert.ok(d.cardCount >= 24, `${d.name} en az 24 kart içermeli`);
});

test('maç kaydı, puanlama, keşif defteri, takas, liderlik', async () => {
  const login = await call('POST', '/api/auth/login', { username: 'oyuncu1', password: 'sifre123' });
  const token = login.data.token;
  const deck = await call('GET', '/api/decks/2');
  const ids = deck.data.cards.slice(0, 10).map((c: any) => c.id);

  const bad = await call('POST', '/api/matches', { ...buildMatch(2, ids), rounds: buildMatch(2, ids).rounds.slice(0, 9) }, token);
  assert.equal(bad.status, 400);

  const created = await call('POST', '/api/matches', buildMatch(2, ids), token);
  assert.equal(created.status, 201);
  const m = created.data.match;
  assert.equal(m.players.length, 2);
  assert.equal(m.players[0].roster.length, 5);
  assert.ok(m.players[0].score > 0);

  const disc = await call('GET', '/api/discoveries', undefined, token);
  const lol = disc.data.decks.find((d: any) => d.id === 2);
  assert.equal(lol.found, created.data.newDiscoveries.length);
  assert.ok(lol.items.filter((i: any) => !i.discovered).every((i: any) => i.title === undefined), 'keşfedilmeyen kural sızmamalı');

  if (m.winnerSeat) {
    const winner = m.players.find((p: any) => p.seat === m.winnerSeat);
    const loser = m.players.find((p: any) => p.seat !== m.winnerSeat);
    const swap = await call('POST', `/api/matches/${m.id}/swap`, { takeCardId: winner.roster[0].id, giveCardId: loser.roster[0].id }, token);
    assert.equal(swap.status, 200);
    assert.ok(swap.data.match.players[0].rematchScore !== null);
    const again = await call('POST', `/api/matches/${m.id}/swap`, { takeCardId: winner.roster[1].id, giveCardId: loser.roster[1].id }, token);
    assert.equal(again.status, 400, 'hak bitince ikinci takas reddedilmeli');
  }

  const lb = await call('GET', '/api/leaderboard');
  assert.ok(lb.data.players.length >= 1);
  const hist = await call('GET', '/api/matches', undefined, token);
  assert.equal(hist.data.matches.length, 1);
});

test('misafir maç kaydedebilir, bütçeyi aşan maç reddedilir', async () => {
  const deck = await call('GET', '/api/decks/3');
  const ids = deck.data.cards.slice(0, 10).map((c: any) => c.id);
  assert.equal((await call('POST', '/api/matches', buildMatch(3, ids))).status, 201);
  const rich = buildMatch(3, ids);
  rich.rounds.forEach((r) => (r.price = 9));
  assert.equal((await call('POST', '/api/matches', rich)).status, 400);
});

test('yönetici yetkisi ve içerik yönetimi', async () => {
  const user = (await call('POST', '/api/auth/login', { username: 'oyuncu1', password: 'sifre123' })).data.token;
  const admin = (await call('POST', '/api/auth/login', { username: 'yonetici', password: 'sifre123' })).data.token;
  assert.equal((await call('GET', '/api/admin/stats', undefined, user)).status, 403);
  assert.equal((await call('GET', '/api/admin/stats')).status, 401);
  const stats = await call('GET', '/api/admin/stats', undefined, admin);
  assert.equal(stats.status, 200);
  assert.ok(stats.data.totals.matches >= 2);

  const card = await call('POST', '/api/admin/decks/3/cards', { name: 'Test Yemek', emoji: '🍕', group: 'Ana Yemek', faction: 'Test', s1: 70, s2: 60 }, admin);
  assert.equal(card.status, 201);
  assert.equal((await call('PUT', `/api/admin/cards/${card.data.id}`, { name: 'Test Yemek 2', s1: 71, s2: 61, group: 'Ana Yemek', faction: 'Test' }, admin)).status, 200);
  assert.equal((await call('DELETE', `/api/admin/cards/${card.data.id}`, undefined, admin)).status, 200);
  assert.equal((await call('PUT', '/api/admin/rules/bargain_weight', { value: 12 }, admin)).status, 200);
  assert.equal((await call('PUT', '/api/admin/rules/bargain_weight', { value: 500 }, admin)).status, 400);
});
