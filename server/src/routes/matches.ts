import { Router } from 'express';
import { db } from '../db.ts';
import { HttpError, optionalAuth, requireAuth } from '../middleware/auth.ts';
import { createMatch, loadMatch, performSwap, type MatchInput } from '../services/matchService.ts';

const router = Router();

/** Biten maçı kaydeder. Giriş yapılmamışsa misafir maçı olarak kaydedilir. */
router.post('/', optionalAuth, (req, res) => {
  const { id, newDiscoveries } = createMatch(req.body as MatchInput, req.user?.id ?? null);
  res.status(201).json({ id, newDiscoveries, match: loadMatch(id) });
});

/** Giriş yapan kullanıcının maç geçmişi. */
router.get('/', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT m.id, m.created_at, m.mode, m.criterion_key, m.winner_seat, m.rematch_winner_seat, d.name AS deck_name, d.emoji AS deck_emoji,
              p1.display_name AS n1, p1.total_score AS s1, p2.display_name AS n2, p2.total_score AS s2
       FROM matches m
       JOIN decks d ON d.id = m.deck_id
       JOIN match_players p1 ON p1.match_id = m.id AND p1.seat = 1
       JOIN match_players p2 ON p2.match_id = m.id AND p2.seat = 2
       WHERE m.owner_user_id = ? ORDER BY m.id DESC LIMIT 100`,
    )
    .all(req.user!.id) as Record<string, any>[];
  res.json({
    matches: rows.map((r) => ({
      id: r.id, createdAt: r.created_at, mode: r.mode, criterionKey: r.criterion_key, winnerSeat: r.winner_seat,
      deckName: r.deck_name, deckEmoji: r.deck_emoji, name1: r.n1, score1: r.s1, name2: r.n2, score2: r.s2,
    })),
  });
});

router.get('/:id', (req, res) => {
  const match = loadMatch(Number(req.params.id));
  if (!match) throw new HttpError(404, 'Maç bulunamadı.');
  res.json({ match });
});

/** Maç sonu takas: kaybeden, kazananın bir kartını kendi kartlarından biriyle değiştirir. */
router.post('/:id/swap', optionalAuth, (req, res) => {
  const id = Number(req.params.id);
  const owner = db.prepare('SELECT owner_user_id FROM matches WHERE id = ?').get(id) as { owner_user_id: number | null } | undefined;
  if (!owner) throw new HttpError(404, 'Maç bulunamadı.');
  if (owner.owner_user_id && owner.owner_user_id !== req.user?.id) throw new HttpError(403, 'Bu maç size ait değil.');
  performSwap(id, Number(req.body?.takeCardId), Number(req.body?.giveCardId));
  res.json({ match: loadMatch(id) });
});

export default router;
