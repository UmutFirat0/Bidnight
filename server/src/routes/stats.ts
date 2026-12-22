import { Router } from 'express';
import { db } from '../db.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

/** Liderlik tablosu: kazanma sayısına göre oyuncular ve en yüksek puanlı kadrolar. */
router.get('/leaderboard', (_req, res) => {
  const players = db
    .prepare(
      `SELECT u.username, COUNT(*) AS matches,
              SUM(CASE WHEN m.winner_seat = mp.seat THEN 1 ELSE 0 END) AS wins,
              ROUND(AVG(mp.total_score), 1) AS avg_score, ROUND(MAX(mp.total_score), 1) AS best_score
       FROM match_players mp
       JOIN matches m ON m.id = mp.match_id
       JOIN users u ON u.id = mp.user_id
       GROUP BY u.id ORDER BY wins DESC, avg_score DESC LIMIT 20`,
    )
    .all();
  const rosters = db
    .prepare(
      `SELECT m.id AS match_id, mp.display_name AS player, mp.total_score AS score, d.name AS deck_name, d.emoji AS deck_emoji
       FROM match_players mp
       JOIN matches m ON m.id = mp.match_id
       JOIN decks d ON d.id = m.deck_id
       WHERE mp.is_bot = 0 ORDER BY mp.total_score DESC LIMIT 10`,
    )
    .all();
  res.json({ players, rosters });
});

/** Keşif Defteri: keşfedilmeyen kuralların içeriği gizli tutulur (sunucudan hiç çıkmaz). Yönetici için hepsi açık gelir. */
router.get('/discoveries', requireAuth, (req, res) => {
  const decks = db.prepare('SELECT id, name, emoji FROM decks WHERE active = 1 ORDER BY id').all() as { id: number; name: string; emoji: string }[];
  const rels = db
    .prepare(
      `SELECT r.id, r.deck_id, r.field, r.a, r.b, r.type, r.bonus, r.title, r.reason, d.discovered_at
       FROM relations r LEFT JOIN discoveries d ON d.relation_id = r.id AND d.user_id = ? ORDER BY r.id`,
    )
    .all(req.user!.id) as Record<string, any>[];
  const isAdmin = req.user!.role === 'admin';
  // Yönetici bütün kuralları görür: keşif tarihi yoksa kural oluşturulma anı yerine boş tarih kullanılır
  if (isAdmin) for (const r of rels) r.discovered_at ??= '';
  const nameOf = db.prepare('SELECT name FROM cards WHERE id = ?');
  const label = (r: Record<string, any>, v: string) => (r.field === 'card' ? ((nameOf.get(Number(v)) as { name: string } | undefined)?.name ?? '?') : v);

  res.json({
    decks: decks.map((d) => {
      const own = rels.filter((r) => r.deck_id === d.id);
      const found = own.filter((r) => r.discovered_at !== null);
      return {
        ...d,
        total: own.length,
        found: found.length,
        items: own.map((r) =>
          r.discovered_at !== null
            ? { id: r.id, discovered: true, type: r.type, bonus: r.bonus, title: r.title, reason: r.reason, members: [label(r, r.a), label(r, r.b)], discoveredAt: r.discovered_at || null }
            : { id: r.id, discovered: false },
        ),
      };
    }),
  });
});

export default router;
