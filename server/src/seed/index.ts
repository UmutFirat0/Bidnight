import bcrypt from 'bcryptjs';
import { db } from '../db.ts';
import { games } from './games.ts';
import { lol } from './lol.ts';
import { foods } from './foods.ts';
import { countries } from './countries.ts';
import { minecraft } from './minecraft.ts';
import { valorant } from './valorant.ts';
import { pokemon } from './pokemon.ts';
import { kulupler } from './kulupler.ts';
import { milli } from './milli.ts';
import { futbolcular } from './futbolcular.ts';
import { tatlilar } from './tatlilar.ts';
import { meyveler } from './meyveler.ts';
import { icecekler } from './icecekler.ts';
import { fastfood } from './fastfood.ts';
import { sehirler } from './sehirler.ts';
import type { SeedDeck } from './types.ts';

// Sıra önemli: ilk dört koleksiyonun kimlikleri (1-4) sabit kalır, yenileri sona eklenir.
// Her koleksiyon kendi alanının (category) içinde listelenir.
export const DECKS: SeedDeck[] = [
  games, lol, foods, countries,
  minecraft, valorant, pokemon,
  tatlilar, meyveler, icecekler, fastfood,
  sehirler,
  kulupler, milli, futbolcular,
];

const CATEGORY_META: Record<string, { emoji: string; description: string; order: number }> = {
  Oyunlar: { emoji: '🎮', description: 'Oyunlar, şampiyonlar ve karakterler', order: 1 },
  'Yemek & İçecek': { emoji: '🍽️', description: 'Sofradan tatlıya, meyveden içeceğe', order: 2 },
  'Coğrafya': { emoji: '🌍', description: 'Ülkeler ve şehirler', order: 3 },
  Futbol: { emoji: '⚽', description: 'Kulüpler, milli takımlar ve efsane futbolcular', order: 4 },
};

export const DEFAULT_RULES: [string, number, string][] = [
  ['card_divisor', 10, 'Kart puanı bölen (ölçüt puanı / bölen = kart puanı)'],
  ['bargain_weight', 10, 'Kelepir bonusu ağırlığı (kart başına en fazla yarısı)'],
  ['balance_per_group', 2, 'Çeşitlilik bonusu (kadrodaki her farklı tür için)'],
  ['leftover_weight', 0.5, 'Artan her 1 TL için bonus'],
  ['fair_min', 1, 'Adil fiyat tabanı (TL)'],
  ['fair_max', 8, 'Adil fiyat tavanı (TL)'],
  ['synergy_cap', 3, 'Aynı kural en fazla kaç kez uygulanır'],
];

/** Veritabanı boşsa örnek veriyi yükler (idempotent). */
export function seedIfEmpty(): void {
  const hasData = db.prepare('SELECT COUNT(*) n FROM categories').get() as { n: number };
  if (hasData.n === 0) {
    const insCat = db.prepare('INSERT INTO categories (name, emoji, description, sort_order) VALUES (?,?,?,?)');
    const insDeck = db.prepare(
      'INSERT INTO decks (category_id, slug, name, emoji, description, image_kind, group_label, faction_label) VALUES (?,?,?,?,?,?,?,?)',
    );
    const insCrit = db.prepare('INSERT INTO criteria (deck_id, key, name) VALUES (?,?,?)');
    const insCard = db.prepare(
      'INSERT INTO cards (deck_id, name, subtitle, emoji, image_ref, group_tag, faction_tag) VALUES (?,?,?,?,?,?,?)',
    );
    const insScore = db.prepare('INSERT INTO card_scores (card_id, criterion_id, score) VALUES (?,?,?)');
    const insRel = db.prepare('INSERT INTO relations (deck_id, field, a, b, type, bonus, title, reason) VALUES (?,?,?,?,?,?,?,?)');

    db.transaction(() => {
      const catIds = new Map<string, number>();
      for (const d of DECKS) {
        if (!catIds.has(d.category)) {
          const m = CATEGORY_META[d.category];
          catIds.set(d.category, Number(insCat.run(d.category, m.emoji, m.description, m.order).lastInsertRowid));
        }
        const deckId = Number(
          insDeck.run(catIds.get(d.category), d.slug, d.name, d.emoji, d.description, d.imageKind, d.groupLabel, d.factionLabel).lastInsertRowid,
        );
        const c1 = Number(insCrit.run(deckId, 'c1', d.criteria[0]).lastInsertRowid);
        const c2 = Number(insCrit.run(deckId, 'c2', d.criteria[1]).lastInsertRowid);
        const nameToId = new Map<string, number>();
        for (const cd of d.cards) {
          const id = Number(insCard.run(deckId, cd.name, cd.sub ?? '', cd.emoji, cd.ref, cd.group, cd.faction).lastInsertRowid);
          nameToId.set(cd.name, id);
          insScore.run(id, c1, cd.s1);
          insScore.run(id, c2, cd.s2);
        }
        for (const rl of d.relations) {
          let a = rl.a;
          let b = rl.b;
          if (rl.field === 'card') {
            const ia = nameToId.get(rl.a);
            const ib = nameToId.get(rl.b);
            if (!ia || !ib) throw new Error(`İlişkideki kart bulunamadı: ${rl.a} / ${rl.b} (${d.slug})`);
            a = String(ia);
            b = String(ib);
          }
          insRel.run(deckId, rl.field, a, b, rl.type, rl.bonus, rl.title, rl.reason);
        }
      }
    })();
  }

  const insRule = db.prepare('INSERT OR IGNORE INTO score_rules (key, value, label) VALUES (?,?,?)');
  for (const [key, value, label] of DEFAULT_RULES) insRule.run(key, value, label);

  // İsteğe bağlı: .env içindeki bilgilerle yönetici hesabı
  const adminUser = process.env.ADMIN_USERNAME?.trim();
  const adminPass = process.env.ADMIN_PASSWORD;
  if (adminUser && adminPass) {
    const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(adminUser);
    if (!exists) {
      const info = db
        .prepare("INSERT INTO users (username, password_hash, role) VALUES (?,?, 'admin')")
        .run(adminUser, bcrypt.hashSync(adminPass, 10));
      db.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(info.lastInsertRowid);
    }
  }
}
