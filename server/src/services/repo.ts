// Veritabanı okuma yardımcıları (depo katmanı). Rotalar SQL yerine bunları kullanır.
import { db } from '../db.ts';
import type { ScoreCard, ScoreRelation, ScoreRules } from './scoring.ts';
import { DEFAULT_RULES } from './scoring.ts';

interface CardRow {
  id: number; name: string; subtitle: string; emoji: string; image_ref: string | null;
  group_tag: string; faction_tag: string; active: number; s1: number; s2: number;
}

const CARD_SQL = `
  SELECT c.id, c.name, c.subtitle, c.emoji, c.image_ref, c.group_tag, c.faction_tag, c.active,
         COALESCE(MAX(CASE WHEN cr.key = 'c1' THEN cs.score END), 0) AS s1,
         COALESCE(MAX(CASE WHEN cr.key = 'c2' THEN cs.score END), 0) AS s2
  FROM cards c
  LEFT JOIN card_scores cs ON cs.card_id = c.id
  LEFT JOIN criteria cr ON cr.id = cs.criterion_id
`;

export const toCardDto = (r: CardRow) => ({
  id: r.id, name: r.name, subtitle: r.subtitle, emoji: r.emoji, imageRef: r.image_ref,
  group: r.group_tag, faction: r.faction_tag, active: !!r.active, s1: r.s1, s2: r.s2,
});

export const toScoreCard = (r: CardRow): ScoreCard => ({
  id: r.id, name: r.name, emoji: r.emoji, group: r.group_tag, faction: r.faction_tag, s1: r.s1, s2: r.s2,
});

export function getDeckCards(deckId: number, onlyActive = true): CardRow[] {
  return db.prepare(`${CARD_SQL} WHERE c.deck_id = ? ${onlyActive ? 'AND c.active = 1' : ''} GROUP BY c.id ORDER BY c.name`).all(deckId) as CardRow[];
}

export function getCardsByIds(ids: number[]): CardRow[] {
  if (ids.length === 0) return [];
  const marks = ids.map(() => '?').join(',');
  return db.prepare(`${CARD_SQL} WHERE c.id IN (${marks}) GROUP BY c.id`).all(...ids) as CardRow[];
}

export function getDeck(deckId: number) {
  const deck = db.prepare('SELECT * FROM decks WHERE id = ?').get(deckId) as
    | { id: number; category_id: number; slug: string; name: string; emoji: string; description: string; image_kind: string; group_label: string; faction_label: string; active: number }
    | undefined;
  if (!deck) return undefined;
  const criteria = db.prepare('SELECT key, name FROM criteria WHERE deck_id = ? ORDER BY key').all(deckId) as { key: 'c1' | 'c2'; name: string }[];
  return {
    id: deck.id, categoryId: deck.category_id, slug: deck.slug, name: deck.name, emoji: deck.emoji,
    description: deck.description, imageKind: deck.image_kind, groupLabel: deck.group_label,
    factionLabel: deck.faction_label, active: !!deck.active, criteria,
  };
}

export function getRelations(deckId: number): ScoreRelation[] {
  return db.prepare('SELECT id, field, a, b, type, bonus, title, reason FROM relations WHERE deck_id = ? ORDER BY id').all(deckId) as ScoreRelation[];
}

export function getRules(): ScoreRules {
  const rows = db.prepare('SELECT key, value FROM score_rules').all() as { key: string; value: number }[];
  const rules: Record<string, number> = { ...DEFAULT_RULES };
  for (const r of rows) rules[r.key] = r.value;
  return rules as unknown as ScoreRules;
}
