import { Router } from 'express';
import { db } from '../db.ts';
import { HttpError } from '../middleware/auth.ts';
import { getDeck, getDeckCards, toCardDto } from '../services/repo.ts';

const router = Router();

/** Kategoriler ve içindeki koleksiyonlar (ana sayfa ve maç kurulumu için). */
router.get('/catalog', (_req, res) => {
  const cats = db.prepare('SELECT id, name, emoji, description FROM categories ORDER BY sort_order, id').all() as {
    id: number; name: string; emoji: string; description: string;
  }[];
  const decks = db
    .prepare(
      `SELECT d.id, d.category_id, d.slug, d.name, d.emoji, d.description, d.image_kind, d.group_label, d.faction_label,
              (SELECT COUNT(*) FROM cards c WHERE c.deck_id = d.id AND c.active = 1) AS card_count,
              (SELECT COUNT(*) FROM relations r WHERE r.deck_id = d.id) AS relation_count
       FROM decks d WHERE d.active = 1 ORDER BY d.id`,
    )
    .all() as Record<string, any>[];
  const crit = db.prepare('SELECT deck_id, key, name FROM criteria ORDER BY key').all() as { deck_id: number; key: string; name: string }[];
  res.json({
    categories: cats.map((c) => ({
      ...c,
      decks: decks
        .filter((d) => d.category_id === c.id)
        .map((d) => ({
          id: d.id, slug: d.slug, name: d.name, emoji: d.emoji, description: d.description, imageKind: d.image_kind,
          groupLabel: d.group_label, factionLabel: d.faction_label, cardCount: d.card_count, relationCount: d.relation_count,
          criteria: crit.filter((x) => x.deck_id === d.id).map(({ key, name }) => ({ key, name })),
        })),
    })),
  });
});

/** Bir koleksiyonun kartları (açık artırma ekranı bu veriyi kullanır). */
router.get('/decks/:id', (req, res) => {
  const deck = getDeck(Number(req.params.id));
  if (!deck || !deck.active) throw new HttpError(404, 'Koleksiyon bulunamadı.');
  res.json({ deck, cards: getDeckCards(deck.id).map(toCardDto) });
});

export default router;
