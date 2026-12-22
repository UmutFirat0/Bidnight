import { card as c, rel as r, type SeedDeck } from './types.ts';

// image_ref = Data Dragon dosya kimliği (ör. Wukong -> MonkeyKing)
const E: Record<string, string> = { 'Savaşçı': '⚔️', 'Büyücü': '🔮', 'Nişancı': '🏹', 'Suikastçı': '🗡️', 'Tank': '🛡️', 'Destek': '💖' };
const l = (name: string, id: string, role: string, region: string, power: number, lore: number) =>
  c(name, E[role], id, role, region, power, lore);

export const lol: SeedDeck = {
  slug: 'lol-sampiyonlari',
  category: 'Oyunlar',
  name: 'LoL Şampiyonları',
  emoji: '🔮',
  description: 'Runeterra şampiyonlarından kadro kur. Bölge dostlukları ve eski düşmanlıklar puanı etkiler.',
  imageKind: 'ddragon',
  groupLabel: 'Rol',
  factionLabel: 'Bölge',
  criteria: ['Oyun Gücü', 'Hikâye (Lore)'],
  cards: [
    // Demacia
    l('Garen', 'Garen', 'Savaşçı', 'Demacia', 78, 80), l('Lux', 'Lux', 'Büyücü', 'Demacia', 82, 88),
    l('Jarvan IV', 'JarvanIV', 'Savaşçı', 'Demacia', 76, 75), l('Fiora', 'Fiora', 'Savaşçı', 'Demacia', 84, 78),
    l('Sona', 'Sona', 'Destek', 'Demacia', 70, 72), l('Vayne', 'Vayne', 'Nişancı', 'Demacia', 88, 70),
    // Noxus
    l('Darius', 'Darius', 'Savaşçı', 'Noxus', 85, 82), l('Draven', 'Draven', 'Nişancı', 'Noxus', 86, 75),
    l('Katarina', 'Katarina', 'Suikastçı', 'Noxus', 84, 80), l('Swain', 'Swain', 'Büyücü', 'Noxus', 80, 85),
    l('Talon', 'Talon', 'Suikastçı', 'Noxus', 78, 70), l('Vladimir', 'Vladimir', 'Büyücü', 'Noxus', 83, 80),
    l('Riven', 'Riven', 'Savaşçı', 'Noxus', 82, 86),
    // Ionia
    l('Ahri', 'Ahri', 'Büyücü', 'Ionia', 86, 88), l('Yasuo', 'Yasuo', 'Savaşçı', 'Ionia', 84, 90),
    l('Yone', 'Yone', 'Suikastçı', 'Ionia', 85, 82), l('Irelia', 'Irelia', 'Savaşçı', 'Ionia', 83, 82),
    l('Akali', 'Akali', 'Suikastçı', 'Ionia', 87, 78), l('Zed', 'Zed', 'Suikastçı', 'Ionia', 88, 83),
    l('Lee Sin', 'LeeSin', 'Savaşçı', 'Ionia', 89, 76), l('Jhin', 'Jhin', 'Nişancı', 'Ionia', 87, 85),
    l('Wukong', 'MonkeyKing', 'Savaşçı', 'Ionia', 79, 68),
    // Piltover
    l('Caitlyn', 'Caitlyn', 'Nişancı', 'Piltover', 88, 78), l('Vi', 'Vi', 'Savaşçı', 'Piltover', 82, 85),
    l('Jayce', 'Jayce', 'Savaşçı', 'Piltover', 81, 80), l('Ezreal', 'Ezreal', 'Nişancı', 'Piltover', 85, 72),
    l('Camille', 'Camille', 'Savaşçı', 'Piltover', 83, 75), l('Orianna', 'Orianna', 'Büyücü', 'Piltover', 80, 76),
    // Zaun
    l('Jinx', 'Jinx', 'Nişancı', 'Zaun', 89, 95), l('Ekko', 'Ekko', 'Suikastçı', 'Zaun', 84, 88),
    l('Singed', 'Singed', 'Tank', 'Zaun', 70, 80), l('Blitzcrank', 'Blitzcrank', 'Tank', 'Zaun', 76, 70),
    l('Warwick', 'Warwick', 'Savaşçı', 'Zaun', 78, 72), l('Viktor', 'Viktor', 'Büyücü', 'Zaun', 82, 84),
    // Freljord
    l('Ashe', 'Ashe', 'Nişancı', 'Freljord', 86, 84), l('Tryndamere', 'Tryndamere', 'Savaşçı', 'Freljord', 83, 78),
    l('Sejuani', 'Sejuani', 'Tank', 'Freljord', 76, 74), l('Braum', 'Braum', 'Destek', 'Freljord', 75, 76),
    l('Lissandra', 'Lissandra', 'Büyücü', 'Freljord', 78, 72), l('Volibear', 'Volibear', 'Savaşçı', 'Freljord', 79, 82),
    l('Olaf', 'Olaf', 'Savaşçı', 'Freljord', 77, 64),
    // Bilgewater
    l('Miss Fortune', 'MissFortune', 'Nişancı', 'Bilgewater', 86, 80), l('Gangplank', 'Gangplank', 'Savaşçı', 'Bilgewater', 80, 82),
    l('Twisted Fate', 'TwistedFate', 'Büyücü', 'Bilgewater', 78, 76), l('Graves', 'Graves', 'Nişancı', 'Bilgewater', 84, 78),
    l('Pyke', 'Pyke', 'Destek', 'Bilgewater', 86, 85), l('Nautilus', 'Nautilus', 'Tank', 'Bilgewater', 80, 78),
    // Gölge Adaları
    l('Thresh', 'Thresh', 'Destek', 'Gölge Adaları', 88, 92), l('Hecarim', 'Hecarim', 'Savaşçı', 'Gölge Adaları', 79, 74),
    l('Karthus', 'Karthus', 'Büyücü', 'Gölge Adaları', 81, 77), l('Mordekaiser', 'Mordekaiser', 'Savaşçı', 'Gölge Adaları', 81, 83),
    l('Kalista', 'Kalista', 'Nişancı', 'Gölge Adaları', 79, 76),
    // Shurima
    l('Azir', 'Azir', 'Büyücü', 'Shurima', 78, 85), l('Nasus', 'Nasus', 'Savaşçı', 'Shurima', 77, 80),
    l('Renekton', 'Renekton', 'Savaşçı', 'Shurima', 80, 76), l('Sivir', 'Sivir', 'Nişancı', 'Shurima', 78, 68),
    l('Xerath', 'Xerath', 'Büyücü', 'Shurima', 79, 72), l('Amumu', 'Amumu', 'Tank', 'Shurima', 74, 88),
    // Targon
    l('Leona', 'Leona', 'Tank', 'Targon', 82, 83), l('Diana', 'Diana', 'Suikastçı', 'Targon', 80, 82),
    l('Pantheon', 'Pantheon', 'Savaşçı', 'Targon', 78, 72), l('Soraka', 'Soraka', 'Destek', 'Targon', 74, 76),
    l('Aphelios', 'Aphelios', 'Nişancı', 'Targon', 88, 86), l('Zoe', 'Zoe', 'Büyücü', 'Targon', 79, 78),
    // Boşluk
    l("Kha’Zix", 'Khazix', 'Suikastçı', 'Boşluk', 82, 72), l("Cho’Gath", 'Chogath', 'Tank', 'Boşluk', 74, 68),
    l("Vel’Koz", 'Velkoz', 'Büyücü', 'Boşluk', 77, 70), l("Kog’Maw", 'KogMaw', 'Nişancı', 'Boşluk', 80, 66),
    l('Malzahar', 'Malzahar', 'Büyücü', 'Boşluk', 80, 72),
    // Bandle Şehri
    l('Teemo', 'Teemo', 'Nişancı', 'Bandle Şehri', 70, 70), l('Tristana', 'Tristana', 'Nişancı', 'Bandle Şehri', 84, 72),
    l('Lulu', 'Lulu', 'Destek', 'Bandle Şehri', 78, 80), l('Veigar', 'Veigar', 'Büyücü', 'Bandle Şehri', 78, 75),
    l('Rumble', 'Rumble', 'Savaşçı', 'Bandle Şehri', 74, 68),
  ],
  relations: [
    ...['Demacia', 'Noxus', 'Ionia', 'Piltover', 'Zaun', 'Freljord', 'Bilgewater', 'Gölge Adaları', 'Shurima', 'Targon', 'Boşluk', 'Bandle Şehri'].map((reg) =>
      r('faction', reg, reg, 'synergy', 3, `${reg} Birliği`, `${reg} şampiyonları aynı toprakların çocukları, birlikte daha güçlü.`)),
    r('faction', 'Demacia', 'Noxus', 'conflict', 4, 'Demacia - Noxus Savaşı', 'İki imparatorluk yüzyıllardır düşman.'),
    r('faction', 'Piltover', 'Zaun', 'conflict', 3, 'İki Şehir Gerilimi', 'Parlak şehir ile alt şehir arasındaki sınıf çatışması.'),
    r('faction', 'Ionia', 'Noxus', 'conflict', 3, 'Ionia İşgali', 'Noxus’un Ionia seferinin yaraları kapanmadı.'),
    r('faction', 'Freljord', 'Noxus', 'conflict', 2, 'Buz ve Kan', 'Noxus orduları Freljord sınırında savaştı.'),
    r('faction', 'Targon', 'Gölge Adaları', 'conflict', 3, 'Işık ve Gölge', 'Dağın ışığı ile Kara Sis zıt uçlarda.'),
    r('faction', 'Boşluk', 'Shurima', 'conflict', 3, 'Boşluk Tehdidi', 'Boşluk, Shurima topraklarını yok etmeye çalıştı.'),
    r('card', 'Garen', 'Lux', 'synergy', 5, 'Crownguard Kardeşleri', 'Garen ve Lux kardeş, Demacia’nın gururu.'),
    r('card', 'Yasuo', 'Yone', 'synergy', 5, 'Kardeşlerin Yolu', 'Ayrı yolları olan iki kardeş yeniden bir arada.'),
    r('card', 'Darius', 'Draven', 'synergy', 5, 'Noxus Kardeşleri', 'Noxus’un iki ünlü kardeşi.'),
    r('card', 'Ashe', 'Tryndamere', 'synergy', 4, 'Buzun Aşk Hikâyesi', 'Freljord’un efsanevi çifti.'),
    r('card', 'Caitlyn', 'Vi', 'synergy', 4, 'Piltover Polisi', 'Şehrin en iyi ortak ekibi.'),
    r('card', 'Ekko', 'Jinx', 'synergy', 4, 'Çocukluk Arkadaşları', 'Zaun sokaklarında birlikte büyüdüler.'),
    r('card', 'Jinx', 'Vi', 'conflict', 4, 'Kardeş Kavgası', 'Vi ile Jinx arasındaki yara hiç kapanmadı.'),
    r('card', 'Miss Fortune', 'Gangplank', 'conflict', 5, 'İntikam', 'Miss Fortune’ın en büyük düşmanı Gangplank.'),
    r('card', 'Leona', 'Diana', 'conflict', 3, 'Güneş ve Ay', 'Solari ile Lunari tarikatları düşman.'),
    r('card', 'Riven', 'Irelia', 'conflict', 3, 'Savaşın İzleri', 'Noxus işgalinin gölgesi iki şampiyonun arasında.'),
    r('group', 'Destek', 'Nişancı', 'synergy', 3, 'Bot Koridoru İkilisi', 'Destek ile nişancı klasik koridor ortağı.'),
    r('group', 'Tank', 'Büyücü', 'synergy', 2, 'Ön Saf, Arka Saf', 'Tank koruyup büyücü patlatıyor.'),
    r('group', 'Nişancı', 'Nişancı', 'conflict', 3, 'Çok Fazla Nişancı', 'Kadroda fazla nişancı korumasız kalır.'),
  ],
};
