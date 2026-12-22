import { card as c, rel as r, type SeedDeck } from './types.ts';

// Resim yok: emoji kullanılır. Puanlar örnek veridir.
const p = (name: string, emoji: string, type: string, region: string, power: number, cute: number) =>
  c(name, emoji, null, type, region, power, cute);

export const pokemon: SeedDeck = {
  slug: 'pokemon',
  category: 'Oyunlar',
  name: 'Pokémon',
  emoji: '⚡',
  description: 'Pikachu’dan Mewtwo’ya en sevilen Pokémon’larla antrenör takımını kur. Tür dengesi önemli!',
  imageKind: 'emoji',
  groupLabel: 'Tür',
  factionLabel: 'Bölge',
  criteria: ['Güç', 'Sevimlilik'],
  cards: [
    p('Bulbasaur', '🌱', 'Çim', 'Kanto', 55, 85), p('Charmander', '🦎', 'Ateş', 'Kanto', 58, 88),
    p('Squirtle', '🐢', 'Su', 'Kanto', 56, 87), p('Venusaur', '🌿', 'Çim', 'Kanto', 82, 60),
    p('Charizard', '🐲', 'Ateş', 'Kanto', 92, 75), p('Blastoise', '🐚', 'Su', 'Kanto', 85, 62),
    p('Pikachu', '⚡', 'Elektrik', 'Kanto', 70, 99), p('Jigglypuff', '🎤', 'Normal', 'Kanto', 35, 92),
    p('Gengar', '👻', 'Hayalet', 'Kanto', 85, 70), p('Alakazam', '🥄', 'Psişik', 'Kanto', 88, 45),
    p('Machamp', '💪', 'Savaşçı', 'Kanto', 84, 40), p('Gyarados', '🌊', 'Su', 'Kanto', 90, 35),
    p('Snorlax', '😴', 'Normal', 'Kanto', 84, 90), p('Dragonite', '🐉', 'Ejderha', 'Kanto', 94, 78),
    p('Mewtwo', '🧬', 'Psişik', 'Kanto', 99, 30), p('Mew', '🐱', 'Psişik', 'Kanto', 90, 88),
    p('Eevee', '🦊', 'Normal', 'Kanto', 45, 97), p('Magikarp', '🐟', 'Su', 'Kanto', 5, 60),
    p('Psyduck', '🦆', 'Su', 'Kanto', 40, 90), p('Meowth', '😼', 'Normal', 'Kanto', 38, 80),
    p('Umbreon', '🌙', 'Karanlık', 'Johto', 70, 85), p('Lugia', '🕊️', 'Psişik', 'Johto', 96, 55),
    p('Rayquaza', '🐍', 'Ejderha', 'Hoenn', 98, 45), p('Blaziken', '🐓', 'Ateş', 'Hoenn', 90, 55),
    p('Gardevoir', '👗', 'Psişik', 'Hoenn', 86, 80), p('Lucario', '🐺', 'Savaşçı', 'Sinnoh', 90, 75),
    p('Garchomp', '🦈', 'Ejderha', 'Sinnoh', 95, 50), p('Greninja', '🐸', 'Su', 'Kalos', 91, 70),
  ],
  relations: [
    r('faction', 'Kanto', 'Kanto', 'synergy', 3, 'Kanto Başlangıcı', 'Efsanenin başladığı bölgeden dost takım.'),
    r('faction', 'Hoenn', 'Hoenn', 'synergy', 3, 'Hoenn Fırtınası', 'Hoenn’in güçlü takımı.'),
    r('group', 'Su', 'Çim', 'synergy', 3, 'Doğanın Dengesi', 'Su bitkiyi besler.'),
    r('group', 'Ateş', 'Çim', 'synergy', 2, 'Orman Yangını Hazırlığı', 'Zıt ama etkili bir kombinasyon.'),
    r('group', 'Ateş', 'Su', 'conflict', 3, 'Buharlaşma', 'Su ateşi söndürür, ikisi birbirini zayıflatır.'),
    r('group', 'Psişik', 'Karanlık', 'conflict', 3, 'Zihin ve Gölge', 'Karanlık Pokémon’lar psişik güce bağışık.'),
    r('group', 'Ejderha', 'Ejderha', 'conflict', 3, 'İki Ejderha', 'İkisi de gücü kendine ister.'),
    r('group', 'Normal', 'Savaşçı', 'synergy', 2, 'Sıradan ve Güçlü', 'Dengeli bir ön hat.'),
    r('card', 'Pikachu', 'Eevee', 'synergy', 4, 'Sevimlilik Çifti', 'Maskotların en tatlı ikilisi.'),
    r('card', 'Charmander', 'Charizard', 'synergy', 3, 'Evrim Zinciri', 'Küçük ateşten büyük ejderhaya.'),
    r('card', 'Bulbasaur', 'Venusaur', 'synergy', 3, 'Çiçek Açıyor', 'Aynı evrim hattı.'),
    r('card', 'Squirtle', 'Blastoise', 'synergy', 3, 'Kabuk Zırhı', 'Aynı evrim hattı.'),
    r('card', 'Mewtwo', 'Mew', 'conflict', 4, 'Klon ve Orijinal', 'Mewtwo kopyası olduğu Mew’la barışmaz.'),
    r('card', 'Gengar', 'Alakazam', 'synergy', 2, 'Zihin ve Hayalet', 'Gizemli ikili.'),
    r('card', 'Snorlax', 'Pikachu', 'synergy', 2, 'Yolu Kapatan Dev', 'İkisi de sevilen karakterler.'),
    r('card', 'Psyduck', 'Magikarp', 'synergy', 2, 'Şanssız İkili', 'Komik ama sevimli bir takım.'),
    r('card', 'Gyarados', 'Magikarp', 'synergy', 3, 'Sabrın Ödülü', 'Magikarp bir gün Gyarados olur.'),
    r('card', 'Rayquaza', 'Garchomp', 'conflict', 3, 'Gökyüzü ve Kara', 'İki ejderha aynı alanı paylaşmaz.'),
    r('card', 'Lucario', 'Machamp', 'synergy', 3, 'Dövüş Okulu', 'İki savaşçı birlikte antrenman yapar.'),
  ],
};
