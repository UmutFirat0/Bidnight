// Yönetici paneli API'si: içerik yönetimi (koleksiyon, kart, ilişki, kural), kullanıcılar, istatistik
import { Router } from 'express';
import { db } from '../db.ts';
import { HttpError, requireAdmin } from '../middleware/auth.ts';

const router = Router();
router.use(requireAdmin);

const str = (v: unknown, max = 80) => String(v ?? '').trim().slice(0, max);
const num = (v: unknown, min: number, max: number, label: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${label} ${min}-${max} arasında tam sayı olmalı.`);
  return n;
};
/** Başka kayıtlar tarafından kullanılan veriyi silmeye çalışınca anlaşılır hata verir. */
function guardedDelete(sql: string, id: number, msg: string) {
  try {
    const info = db.prepare(sql).run(id);
    if (info.changes === 0) throw new HttpError(404, 'Kayıt bulunamadı.');
  } catch (e: any) {
    if (e instanceof HttpError) throw e;
    if (String(e.code).startsWith('SQLITE_CONSTRAINT')) throw new HttpError(409, msg);
    throw e;
  }
}

// ---- İstatistik ----
router.get('/stats', (_req, res) => {
  const one = (sql: string) => db.prepare(sql).get() as Record<string, number>;
  const totals = {
    users: one('SELECT COUNT(*) n FROM users').n,
    matches: one('SELECT COUNT(*) n FROM matches').n,
    cards: one('SELECT COUNT(*) n FROM cards WHERE active = 1').n,
    relations: one('SELECT COUNT(*) n FROM relations').n,
    discoveries: one('SELECT COUNT(*) n FROM discoveries').n,
    avgScore: one('SELECT ROUND(AVG(total_score),1) n FROM match_players WHERE is_bot = 0').n ?? 0,
  };
  const byDeck = db
    .prepare('SELECT d.name, d.emoji, COUNT(m.id) AS n FROM decks d LEFT JOIN matches m ON m.deck_id = d.id GROUP BY d.id ORDER BY n DESC')
    .all();
  const byMode = db.prepare('SELECT mode, COUNT(*) AS n FROM matches GROUP BY mode').all();
  const perDay = db
    .prepare("SELECT date(created_at) AS day, COUNT(*) AS n FROM matches WHERE created_at >= datetime('now','-13 days') GROUP BY day ORDER BY day")
    .all();
  const topCards = db
    .prepare(
      `SELECT c.name, c.emoji, COUNT(*) AS n, ROUND(AVG(r.price),1) AS avg_price
       FROM rounds r JOIN cards c ON c.id = r.card_id GROUP BY c.id ORDER BY n DESC, avg_price DESC LIMIT 8`,
    )
    .all();
  const topRelations = db
    .prepare(
      `SELECT r.title, r.type, COUNT(*) AS n FROM discoveries x JOIN relations r ON r.id = x.relation_id
       GROUP BY r.id ORDER BY n DESC LIMIT 6`,
    )
    .all();
  res.json({ totals, byDeck, byMode, perDay, topCards, topRelations });
});

// ---- Kategoriler ve koleksiyonlar ----
router.get('/categories', (_req, res) => {
  res.json({ categories: db.prepare('SELECT id, name, emoji FROM categories ORDER BY sort_order, id').all() });
});
router.post('/categories', (req, res) => {
  const name = str(req.body?.name, 30);
  if (!name) throw new HttpError(400, 'Kategori adı gerekli.');
  try {
    const info = db.prepare('INSERT INTO categories (name, emoji, description) VALUES (?,?,?)').run(name, str(req.body?.emoji, 4) || '🎲', str(req.body?.description, 120));
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  } catch {
    throw new HttpError(409, 'Bu kategori zaten var.');
  }
});

router.get('/decks', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT d.*, c.name AS category_name,
              (SELECT COUNT(*) FROM cards x WHERE x.deck_id = d.id) AS card_count,
              (SELECT COUNT(*) FROM relations r WHERE r.deck_id = d.id) AS relation_count,
              (SELECT COUNT(*) FROM matches m WHERE m.deck_id = d.id) AS match_count
       FROM decks d JOIN categories c ON c.id = d.category_id ORDER BY d.id`,
    )
    .all() as Record<string, any>[];
  const crit = db.prepare('SELECT deck_id, key, name FROM criteria').all() as { deck_id: number; key: string; name: string }[];
  res.json({
    decks: rows.map((d) => ({
      id: d.id, categoryId: d.category_id, categoryName: d.category_name, slug: d.slug, name: d.name, emoji: d.emoji, description: d.description,
      imageKind: d.image_kind, groupLabel: d.group_label, factionLabel: d.faction_label, active: !!d.active,
      cardCount: d.card_count, relationCount: d.relation_count, matchCount: d.match_count,
      crit1: crit.find((c) => c.deck_id === d.id && c.key === 'c1')?.name ?? '', crit2: crit.find((c) => c.deck_id === d.id && c.key === 'c2')?.name ?? '',
    })),
  });
});

function readDeckBody(body: any) {
  const name = str(body?.name, 40);
  if (!name) throw new HttpError(400, 'Koleksiyon adı gerekli.');
  const imageKind = ['emoji', 'ddragon', 'steam'].includes(body?.imageKind) ? body.imageKind : 'emoji';
  return {
    name, emoji: str(body?.emoji, 4) || '🃏', description: str(body?.description, 200), imageKind,
    groupLabel: str(body?.groupLabel, 20) || 'Tür', factionLabel: str(body?.factionLabel, 20) || 'Grup',
    crit1: str(body?.crit1, 30) || 'Ölçüt 1', crit2: str(body?.crit2, 30) || 'Ölçüt 2',
  };
}
const slugify = (s: string) =>
  s.toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

router.post('/decks', (req, res) => {
  const d = readDeckBody(req.body);
  const categoryId = num(req.body?.categoryId, 1, 1e9, 'Kategori');
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(categoryId)) throw new HttpError(400, 'Kategori bulunamadı.');
  let slug = slugify(d.name) || 'koleksiyon';
  if (db.prepare('SELECT 1 FROM decks WHERE slug = ?').get(slug)) slug += `-${Date.now() % 10000}`;
  const id = db.transaction(() => {
    const info = db
      .prepare('INSERT INTO decks (category_id, slug, name, emoji, description, image_kind, group_label, faction_label) VALUES (?,?,?,?,?,?,?,?)')
      .run(categoryId, slug, d.name, d.emoji, d.description, d.imageKind, d.groupLabel, d.factionLabel);
    db.prepare('INSERT INTO criteria (deck_id, key, name) VALUES (?, ?, ?)').run(info.lastInsertRowid, 'c1', d.crit1);
    db.prepare('INSERT INTO criteria (deck_id, key, name) VALUES (?, ?, ?)').run(info.lastInsertRowid, 'c2', d.crit2);
    return Number(info.lastInsertRowid);
  })();
  res.status(201).json({ id });
});

router.put('/decks/:id', (req, res) => {
  const id = Number(req.params.id);
  const d = readDeckBody(req.body);
  db.transaction(() => {
    const info = db
      .prepare('UPDATE decks SET name=?, emoji=?, description=?, image_kind=?, group_label=?, faction_label=?, active=? WHERE id=?')
      .run(d.name, d.emoji, d.description, d.imageKind, d.groupLabel, d.factionLabel, req.body?.active === false ? 0 : 1, id);
    if (info.changes === 0) throw new HttpError(404, 'Koleksiyon bulunamadı.');
    db.prepare("UPDATE criteria SET name = ? WHERE deck_id = ? AND key = 'c1'").run(d.crit1, id);
    db.prepare("UPDATE criteria SET name = ? WHERE deck_id = ? AND key = 'c2'").run(d.crit2, id);
  })();
  res.json({ ok: true });
});

router.delete('/decks/:id', (req, res) => {
  guardedDelete('DELETE FROM decks WHERE id = ?', Number(req.params.id), 'Bu koleksiyonda oynanmış maçlar var. Silmek yerine pasif yapın.');
  res.json({ ok: true });
});

// ---- Kartlar ----
router.get('/decks/:id/cards', (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.name, c.emoji, c.image_ref, c.group_tag, c.faction_tag, c.active,
              COALESCE(MAX(CASE WHEN cr.key='c1' THEN cs.score END),0) AS s1, COALESCE(MAX(CASE WHEN cr.key='c2' THEN cs.score END),0) AS s2
       FROM cards c LEFT JOIN card_scores cs ON cs.card_id = c.id LEFT JOIN criteria cr ON cr.id = cs.criterion_id
       WHERE c.deck_id = ? GROUP BY c.id ORDER BY c.name`,
    )
    .all(Number(req.params.id)) as Record<string, any>[];
  res.json({ cards: rows.map((r) => ({ id: r.id, name: r.name, emoji: r.emoji, imageRef: r.image_ref, group: r.group_tag, faction: r.faction_tag, active: !!r.active, s1: r.s1, s2: r.s2 })) });
});

function saveCard(deckId: number, body: any, cardId?: number): number {
  const name = str(body?.name, 40);
  if (!name) throw new HttpError(400, 'Kart adı gerekli.');
  const s1 = num(body?.s1, 0, 100, 'Puan 1');
  const s2 = num(body?.s2, 0, 100, 'Puan 2');
  const vals = [name, str(body?.emoji, 8) || '🃏', str(body?.imageRef, 60) || null, str(body?.group, 30), str(body?.faction, 30)] as const;
  return db.transaction(() => {
    let id = cardId;
    if (id) {
      const info = db.prepare('UPDATE cards SET name=?, emoji=?, image_ref=?, group_tag=?, faction_tag=?, active=? WHERE id=?').run(...vals, body?.active === false ? 0 : 1, id);
      if (info.changes === 0) throw new HttpError(404, 'Kart bulunamadı.');
    } else {
      id = Number(db.prepare('INSERT INTO cards (deck_id, name, emoji, image_ref, group_tag, faction_tag) VALUES (?,?,?,?,?,?)').run(deckId, ...vals).lastInsertRowid);
    }
    const crit = db.prepare('SELECT c.id, c.key FROM criteria c JOIN cards k ON k.deck_id = c.deck_id WHERE k.id = ?').all(id) as { id: number; key: string }[];
    const up = db.prepare('INSERT INTO card_scores (card_id, criterion_id, score) VALUES (?,?,?) ON CONFLICT(card_id, criterion_id) DO UPDATE SET score = excluded.score');
    for (const c of crit) up.run(id, c.id, c.key === 'c1' ? s1 : s2);
    return id;
  })();
}
router.post('/decks/:id/cards', (req, res) => {
  if (!db.prepare('SELECT 1 FROM decks WHERE id = ?').get(Number(req.params.id))) throw new HttpError(404, 'Koleksiyon bulunamadı.');
  res.status(201).json({ id: saveCard(Number(req.params.id), req.body) });
});
router.put('/cards/:id', (req, res) => {
  const row = db.prepare('SELECT deck_id FROM cards WHERE id = ?').get(Number(req.params.id)) as { deck_id: number } | undefined;
  if (!row) throw new HttpError(404, 'Kart bulunamadı.');
  saveCard(row.deck_id, req.body, Number(req.params.id));
  res.json({ ok: true });
});
router.delete('/cards/:id', (req, res) => {
  guardedDelete('DELETE FROM cards WHERE id = ?', Number(req.params.id), 'Bu kart oynanmış maçlarda kullanılmış. Silmek yerine pasif yapın.');
  res.json({ ok: true });
});

// ---- İlişkiler (uyum / uyumsuzluk kuralları) ----
router.get('/decks/:id/relations', (req, res) => {
  const rows = db.prepare('SELECT * FROM relations WHERE deck_id = ? ORDER BY id').all(Number(req.params.id)) as Record<string, any>[];
  const nameOf = db.prepare('SELECT name FROM cards WHERE id = ?');
  const label = (r: Record<string, any>, v: string) => (r.field === 'card' ? ((nameOf.get(Number(v)) as { name: string } | undefined)?.name ?? '?') : v);
  res.json({ relations: rows.map((r) => ({ id: r.id, field: r.field, a: r.a, b: r.b, aLabel: label(r, r.a), bLabel: label(r, r.b), type: r.type, bonus: r.bonus, title: r.title, reason: r.reason })) });
});
function readRelation(body: any) {
  const field = body?.field;
  if (!['faction', 'group', 'card'].includes(field)) throw new HttpError(400, 'Kural alanı geçersiz.');
  if (!['synergy', 'conflict'].includes(body?.type)) throw new HttpError(400, 'Kural türü geçersiz.');
  const a = str(body?.a, 40);
  const b = str(body?.b, 40);
  if (!a || !b) throw new HttpError(400, 'İki taraf da gerekli.');
  const title = str(body?.title, 50);
  if (!title) throw new HttpError(400, 'Kural başlığı gerekli.');
  return { field, a, b, type: body.type, bonus: num(body?.bonus, 1, 20, 'Bonus'), title, reason: str(body?.reason, 160) };
}
router.post('/decks/:id/relations', (req, res) => {
  const r = readRelation(req.body);
  const info = db.prepare('INSERT INTO relations (deck_id, field, a, b, type, bonus, title, reason) VALUES (?,?,?,?,?,?,?,?)').run(Number(req.params.id), r.field, r.a, r.b, r.type, r.bonus, r.title, r.reason);
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});
router.put('/relations/:id', (req, res) => {
  const r = readRelation(req.body);
  const info = db.prepare('UPDATE relations SET field=?, a=?, b=?, type=?, bonus=?, title=?, reason=? WHERE id=?').run(r.field, r.a, r.b, r.type, r.bonus, r.title, r.reason, Number(req.params.id));
  if (info.changes === 0) throw new HttpError(404, 'Kural bulunamadı.');
  res.json({ ok: true });
});
router.delete('/relations/:id', (req, res) => {
  guardedDelete('DELETE FROM relations WHERE id = ?', Number(req.params.id), 'Kural silinemedi.');
  res.json({ ok: true });
});

// ---- Puan kuralları (katsayılar) ----
router.get('/rules', (_req, res) => {
  res.json({ rules: db.prepare('SELECT key, value, label FROM score_rules ORDER BY rowid').all() });
});
router.put('/rules/:key', (req, res) => {
  const value = Number(req.body?.value);
  if (!Number.isFinite(value) || value < 0 || value > 100) throw new HttpError(400, 'Değer 0-100 arasında olmalı.');
  const info = db.prepare('UPDATE score_rules SET value = ? WHERE key = ?').run(value, String(req.params.key));
  if (info.changes === 0) throw new HttpError(404, 'Kural bulunamadı.');
  res.json({ ok: true });
});

// ---- Kullanıcılar ----
router.get('/users', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.role, u.created_at,
              (SELECT COUNT(*) FROM matches m WHERE m.owner_user_id = u.id) AS match_count,
              (SELECT COUNT(*) FROM discoveries d WHERE d.user_id = u.id) AS discovery_count
       FROM users u ORDER BY u.id`,
    )
    .all() as Record<string, any>[];
  res.json({ users: rows.map((u) => ({ id: u.id, username: u.username, role: u.role, createdAt: u.created_at, matchCount: u.match_count, discoveryCount: u.discovery_count })) });
});
router.put('/users/:id/role', (req, res) => {
  const role = req.body?.role;
  if (!['user', 'admin'].includes(role)) throw new HttpError(400, 'Geçersiz rol.');
  const id = Number(req.params.id);
  if (id === req.user!.id) throw new HttpError(400, 'Kendi rolünüzü değiştiremezsiniz.');
  const info = db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  if (info.changes === 0) throw new HttpError(404, 'Kullanıcı bulunamadı.');
  res.json({ ok: true });
});
router.delete('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user!.id) throw new HttpError(400, 'Kendi hesabınızı silemezsiniz.');
  guardedDelete('DELETE FROM users WHERE id = ?', id, 'Kullanıcı silinemedi.');
  res.json({ ok: true });
});

export default router;
