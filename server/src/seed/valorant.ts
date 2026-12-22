import { card as c, rel as r, type SeedDeck } from './types.ts';

// Resim yok: emoji kullanılır. Puanlar örnek veridir.
const a = (name: string, emoji: string, role: string, country: string, combat: number, support: number) =>
  c(name, emoji, null, role, country, combat, support);

export const valorant: SeedDeck = {
  slug: 'valorant-ajanlar',
  category: 'Oyunlar',
  name: 'Valorant Ajanları',
  emoji: '🎯',
  description: 'Düellocusundan gözcüsüne en iyi ajanlarla 5 kişilik takımını kur. Rol dengesi kazandırır.',
  imageKind: 'emoji',
  groupLabel: 'Rol',
  factionLabel: 'Ülke',
  criteria: ['Çatışma Gücü', 'Takıma Katkı'],
  cards: [
    a('Jett', '💨', 'Düellocu', 'Güney Kore', 92, 45), a('Reyna', '🌙', 'Düellocu', 'Meksika', 90, 35),
    a('Phoenix', '🔥', 'Düellocu', 'İngiltere', 80, 55), a('Raze', '💥', 'Düellocu', 'Brezilya', 88, 50),
    a('Yoru', '🌀', 'Düellocu', 'Japonya', 78, 45), a('Neon', '⚡', 'Düellocu', 'Filipinler', 85, 40),
    a('Iso', '🛡️', 'Düellocu', 'Çin', 82, 35),
    a('Brimstone', '🎖️', 'Kontrolcü', 'ABD', 68, 85), a('Viper', '🧪', 'Kontrolcü', 'ABD', 72, 88),
    a('Omen', '👤', 'Kontrolcü', 'Bilinmiyor', 70, 82), a('Astra', '⭐', 'Kontrolcü', 'Gana', 60, 92),
    a('Harbor', '🌊', 'Kontrolcü', 'Hindistan', 65, 80),
    a('Sage', '💚', 'Gözcü', 'Çin', 45, 95), a('Cypher', '🕵️', 'Gözcü', 'Fas', 70, 85),
    a('Killjoy', '🤖', 'Gözcü', 'Almanya', 72, 86), a('Chamber', '🎩', 'Gözcü', 'Fransa', 88, 55),
    a('Deadlock', '🕸️', 'Gözcü', 'Norveç', 60, 78),
    a('Sova', '🏹', 'Başlatıcı', 'Rusya', 75, 90), a('Breach', '🔨', 'Başlatıcı', 'İsveç', 68, 88),
    a('Skye', '🐺', 'Başlatıcı', 'Avustralya', 65, 90), a('KAY/O', '🦾', 'Başlatıcı', 'Bilinmiyor', 78, 85),
    a('Fade', '👁️', 'Başlatıcı', 'Türkiye', 72, 90), a('Gekko', '🦎', 'Başlatıcı', 'ABD', 70, 87),
    a('Tejo', '🚀', 'Başlatıcı', 'Kolombiya', 74, 84),
  ],
  relations: [
    r('faction', 'ABD', 'ABD', 'synergy', 3, 'Yankee Takımı', 'Aynı ülkenin ajanları aynı dili konuşur.'),
    r('group', 'Düellocu', 'Başlatıcı', 'synergy', 4, 'Bilgi Sonra Giriş', 'Başlatıcı bilgi verir, düellocu içeri dalar.'),
    r('group', 'Kontrolcü', 'Gözcü', 'synergy', 3, 'Kapalı Alan Savunması', 'Duman ve tuzak birlikte iyi çalışır.'),
    r('group', 'Düellocu', 'Düellocu', 'conflict', 3, 'Herkes Önde', 'Girecek kimse kalmaz, hepsi aynı anda dalar.'),
    r('group', 'Gözcü', 'Gözcü', 'conflict', 3, 'Hep Savunma', 'Takım saldırıya geçemez.'),
    r('card', 'Brimstone', 'Viper', 'synergy', 4, 'Duman Ustaları', 'Duman ve zehir perdesi harita kontrolü sağlar.'),
    r('card', 'Sova', 'Fade', 'synergy', 4, 'İz Sürücüler', 'Düşmanın yeri saklanamaz.'),
    r('card', 'Breach', 'Raze', 'synergy', 4, 'Patlama İkilisi', 'Duvarları birlikte yıkarlar.'),
    r('card', 'Killjoy', 'Cypher', 'synergy', 3, 'Tuzak Odası', 'Gözetleme ve savunma kilidi.'),
    r('card', 'Jett', 'Sage', 'synergy', 2, 'Hızlı Giriş, Güvenli Dönüş', 'Sage iyileştirir, Jett yine dalar.'),
    r('card', 'Phoenix', 'Jett', 'conflict', 3, 'Aynı Rolde İki Yıldız', 'İkisi de ilk dalmak ister.'),
    r('card', 'Reyna', 'Yoru', 'conflict', 2, 'Yalnız Kurtlar', 'İkisi de tek başına oynamayı sever.'),
    r('card', 'Omen', 'KAY/O', 'conflict', 2, 'Gölge ve Makine', 'Biri gizli, biri gürültücü: uyum yok.'),
    r('card', 'Astra', 'Harbor', 'synergy', 3, 'Çifte Perde', 'İki kontrolcü haritayı kilitler.'),
    r('card', 'Skye', 'Sage', 'synergy', 3, 'Şifacı Takımı', 'Takımın sağlığı garanti.'),
  ],
};
