// Resim bağlantıları: Pokémon (Pokédex numarası) ve Valorant (ajan adı). Bayraklar kartın bayrak emojisinden otomatik bulunur.
// image_ref değeri "poke:25" ya da "valo:Jett" biçimindedir; arayüz bunu resim adresine çevirir.
import { db } from '../db.ts';

const POKEMON: Record<string, number> = {
  Bulbasaur: 1, Charmander: 4, Squirtle: 7, Venusaur: 3, Charizard: 6, Blastoise: 9, Pikachu: 25, Jigglypuff: 39,
  Gengar: 94, Alakazam: 65, Machamp: 68, Gyarados: 130, Snorlax: 143, Dragonite: 149, Mewtwo: 150, Mew: 151,
  Eevee: 133, Magikarp: 129, Psyduck: 54, Meowth: 52, Umbreon: 197, Lugia: 249, Rayquaza: 384, Blaziken: 257,
  Gardevoir: 282, Lucario: 448, Garchomp: 445, Greninja: 658,
};
const VALORANT = [
  'Jett', 'Reyna', 'Phoenix', 'Raze', 'Yoru', 'Neon', 'Iso', 'Brimstone', 'Viper', 'Omen', 'Astra', 'Harbor', 'Sage',
  'Cypher', 'Killjoy', 'Chamber', 'Deadlock', 'Sova', 'Breach', 'Skye', 'KAY/O', 'Fade', 'Gekko', 'Tejo',
];

/** Resim bağlantısı boş olan kartlara ekler. Her açılışta çalışır, mevcut veritabanlarını da günceller. */
export function applyImageRefs(): void {
  const upd = db.prepare(
    "UPDATE cards SET image_ref = ? WHERE image_ref IS NULL AND name = ? AND deck_id = (SELECT id FROM decks WHERE slug = ?)",
  );
  db.transaction(() => {
    for (const [name, no] of Object.entries(POKEMON)) upd.run(`poke:${no}`, name, 'pokemon');
    for (const name of VALORANT) upd.run(`valo:${name}`, name, 'valorant-ajanlar');
  })();
}
