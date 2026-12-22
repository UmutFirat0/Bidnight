import { card as c, rel as r, type SeedDeck } from './types.ts';

// Resim yok: emoji kullanılır. Puanlar örnek veridir. Alkollü içecek yoktur.
const d = (name: string, emoji: string, kind: string, origin: string, taste: number, energy: number) =>
  c(name, emoji, null, kind, origin, taste, energy);

export const icecekler: SeedDeck = {
  slug: 'icecekler',
  category: 'Yemek & İçecek',
  name: 'İçecekler',
  emoji: '🥤',
  description: 'Çaydan latte’ye, ayrandan kolaya kendi içecek menünü kur. Ne çok kafein, ne çok şeker.',
  imageKind: 'emoji',
  groupLabel: 'Tür',
  factionLabel: 'Köken',
  criteria: ['Tat', 'Enerji'],
  cards: [
    d('Türk Çayı', '🍵', 'Sıcak', 'Türkiye', 90, 50), d('Türk Kahvesi', '☕', 'Sıcak', 'Türkiye', 88, 75),
    d('Salep', '🥛', 'Sıcak', 'Türkiye', 80, 35), d('Boza', '🥣', 'Soğuk', 'Türkiye', 70, 40),
    d('Ayran', '🥛', 'Soğuk', 'Türkiye', 82, 25), d('Şalgam', '🟣', 'Soğuk', 'Türkiye', 68, 15),
    d('Ihlamur', '🌼', 'Sıcak', 'Türkiye', 72, 15), d('Adaçayı', '🌿', 'Sıcak', 'Türkiye', 68, 15),
    d('Limonata', '🍋', 'Soğuk', 'Türkiye', 85, 30), d('Gazoz', '🫧', 'Gazlı', 'Türkiye', 75, 35),
    d('Espresso', '☕', 'Sıcak', 'İtalya', 88, 90), d('Latte', '☕', 'Sıcak', 'İtalya', 90, 65),
    d('Cappuccino', '☕', 'Sıcak', 'İtalya', 89, 65), d('Filtre Kahve', '☕', 'Sıcak', 'ABD', 78, 70),
    d('Iced Latte', '🧋', 'Soğuk', 'ABD', 87, 65), d('Sıcak Çikolata', '🍫', 'Sıcak', 'İsviçre', 92, 45),
    d('Matcha', '🍵', 'Sıcak', 'Japonya', 80, 70), d('Yeşil Çay', '🍵', 'Sıcak', 'Japonya', 72, 45),
    d('Bubble Tea', '🧋', 'Soğuk', 'Tayvan', 88, 50), d('Kola', '🥤', 'Gazlı', 'ABD', 85, 60),
    d('Soda', '🫧', 'Gazlı', 'Türkiye', 55, 5), d('Maden Suyu', '💧', 'Gazlı', 'Türkiye', 60, 5),
    d('Portakal Suyu', '🍊', 'Meyve Suyu', 'İspanya', 88, 55), d('Nar Suyu', '🔴', 'Meyve Suyu', 'Türkiye', 80, 55),
    d('Smoothie', '🥤', 'Meyve Suyu', 'ABD', 86, 60), d('Milkshake', '🥤', 'Süt Bazlı', 'ABD', 92, 55),
    d('Kefir', '🥛', 'Süt Bazlı', 'Rusya', 65, 35), d('Enerji İçeceği', '⚡', 'Gazlı', 'Avusturya', 60, 98),
    d('Buzlu Çay', '🧊', 'Soğuk', 'ABD', 82, 40),
  ],
  relations: [
    r('faction', 'Türkiye', 'Türkiye', 'synergy', 3, 'Türk Sofrası', 'Çay, ayran ve şalgam bir arada.'),
    r('faction', 'İtalya', 'İtalya', 'synergy', 3, 'Kafe Menüsü', 'İtalyan kahve kültürü.'),
    r('faction', 'Japonya', 'Japonya', 'synergy', 3, 'Çay Seremonisi', 'Sakin ve zarif bir mola.'),
    r('faction', 'ABD', 'ABD', 'synergy', 2, 'Drive-in Menüsü', 'Büyük bardak, büyük keyif.'),
    r('group', 'Sıcak', 'Soğuk', 'synergy', 2, 'Her Mevsime Uygun', 'Sıcak ve soğuk bir arada denge sağlar.'),
    r('group', 'Gazlı', 'Gazlı', 'conflict', 3, 'Gaz Fazlası', 'İki gazlı içecek midede şişkinlik yapar.'),
    r('group', 'Meyve Suyu', 'Süt Bazlı', 'conflict', 2, 'Kesilen Süt', 'Meyve suyu ile süt iyi anlaşmaz.'),
    r('card', 'Türk Çayı', 'Türk Kahvesi', 'conflict', 3, 'İki Kafein Bombası', 'Peş peşe içilince çarpıntı yapar.'),
    r('card', 'Espresso', 'Enerji İçeceği', 'conflict', 4, 'Kalp Çarpıntısı', 'Aşırı kafein, gece uyku yok.'),
    r('card', 'Kola', 'Enerji İçeceği', 'conflict', 3, 'Şeker Fırtınası', 'Çok şeker, çok kafein.'),
    r('card', 'Latte', 'Espresso', 'conflict', 2, 'Aynı Kökten', 'İkisi de aynı espressodan türüyor.'),
    r('card', 'Ayran', 'Şalgam', 'synergy', 3, 'Ekşi İkili', 'Kebabın yanında ikisi de bulunur.'),
    r('card', 'Milkshake', 'Kola', 'conflict', 2, 'Süt ve Gaz', 'Ağır ve gazlı bir karışım.'),
    r('card', 'Matcha', 'Yeşil Çay', 'conflict', 2, 'Aynı Yaprak', 'İkisi de yeşil çay, tekrar gibi.'),
    r('card', 'Limonata', 'Buzlu Çay', 'synergy', 3, 'Yaz Serinliği', 'Soğuk içeceklerin yaz dostu.'),
    r('card', 'Salep', 'Sıcak Çikolata', 'synergy', 3, 'Kış Sıcaklığı', 'Kış akşamının iki sevgilisi.'),
    r('card', 'Portakal Suyu', 'Smoothie', 'synergy', 2, 'Vitamin Hamlesi', 'Güne enerjik başlangıç.'),
    r('card', 'Bubble Tea', 'Soda', 'conflict', 2, 'İnci ve Köpük', 'İnciler gazlı içecekte çöker.'),
  ],
};
