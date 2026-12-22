# 🔨 Bidnight

**Hazırlayan:** Umut Fırat · **Öğrenci No:** 20242425021 · MBP 221 Final Projesi

MBP 221 Final Projesi. **20 TL bütçeyle açık artırma usulü kadro kurma oyunu.** İki oyuncu (aynı cihazda iki kişi ya da bota karşı) sırayla fiyat yükseltir; "Alsın" denince kart son teklifi verene geçer. 10 tur sonunda 5'er kartlık kadrolar; kart puanları, kelepir bonusu, **uyum / uyumsuzluk** kuralları, çeşitlilik ve artan bütçeye göre puanlanır. Keşfedilen kurallar kullanıcının **Keşif Defteri**'nde açılır.

## Özellikler
- 4 alan, 15 koleksiyon, 500'den fazla kart. Önce alan, sonra alanın içinden koleksiyon seçilir:
  - Oyunlar: Bilgisayar Oyunları, LoL Şampiyonları, Minecraft Moblar, Valorant Ajanları, Pokémon
  - Yemek & İçecek: Yemekler, Tatlılar, Meyveler, İçecekler, Fast Food
  - Coğrafya: Dünya Ülkeleri, Dünya Şehirleri
  - Futbol: Avrupa Kulüpleri, Milli Takımlar, Efsane Futbolcular
- Klavye ile açık artırma (↑ ↓ fiyat, Enter teklif, Boşluk "Alsın"), 3 bot kişiliği, kör mod
- Koleksiyon bazında değerlendirme ölçütü seçimi (ör. Oyun Gücü / Hikâye / Karma)
- Uyum / uyumsuzluk kuralları, animasyonlu puan dökümü, maç sonu takas ve rövanş skoru
- Kullanıcı hesabı (JWT), misafir oyuncu, maç geçmişi, liderlik tablosu, Keşif Defteri
- Yönetici paneli: koleksiyon / kart / kural yönetimi, puan katsayıları, kullanıcılar, istatistik grafikleri
- 6 tema, her biri koyu ve açık modlu (Orijinal, Minecraft, Dark Souls, God of War, The Last of Us, GTA 6); menüdeki 🌙/☀️ düğmesiyle mod değişir, tüm paletler WCAG kontrast testinden geçer

## Kurulum ve çalıştırma
Gereksinim: **Node.js 22 veya üstü** (npm ile birlikte gelir). `node -v` ile sürümü kontrol edebilirsiniz.

**1. Projeyi açın.** Zip dosyasını bir klasöre çıkarın. İçinden `Bidnight` klasörü çıkar.
- **WebStorm:** `Bidnight` klasörünü WebStorm penceresine sürükleyin (ya da File → Open) ve alttaki **Terminal** sekmesini açın.
- **Başka bir editör (VS Code vb.):** `Bidnight` klasörünü açıp editörün terminalini kullanın.
- **Editörsüz:** Komut satırında (Windows: cmd ya da PowerShell, Mac/Linux: Terminal) `cd` ile `Bidnight` klasörüne girin.

**2. Terminalde (Bidnight klasöründeyken) sırayla çalıştırın:**

```bash
npm run kur          # kök, server, client ve mobile bağımlılıklarını kurar (ilk seferde birkaç dakika sürer)
cp .env.example .env # Windows (cmd): copy .env.example .env  → JWT_SECRET değerini değiştirin
npm run dev          # API (3001) + arayüz (5173) birlikte başlar
```
**3. Tarayıcıda** http://localhost:5173 adresini açın. Sonraki çalıştırmalarda yalnızca `npm run dev` yeterlidir; durdurmak için terminalde Ctrl+C.

- Veritabanı (SQLite) ve 500'den fazla örnek kart **ilk açılışta otomatik** oluşturulur (`server/data/`).
- Siteye **ilk kayıt olan kullanıcı yönetici** olur. (İsterseniz `.env` içine `ADMIN_USERNAME` / `ADMIN_PASSWORD` yazarak açılışta yönetici hesabı da oluşturabilirsiniz.)
- Kart resimleri internetten yüklenir (LoL: Data Dragon, bilgisayar oyunları: Steam, ülkeler ve milli takımlar: bayraklar, Pokémon: PokeAPI, Valorant: valorant-api.com; diğer koleksiyonlarda emoji; kulüp, şehir ve futbolcu kartlarında ülke bayrağı); internet yoksa ya da resim bulunamazsa emoji gösterilir. Çevrimdışı demo için resimleri indirmek isterseniz (API çalışırken, ikinci terminalde): `npm run resimleri-indir`

## Mobil uygulama (Expo, Android Studio emülatörü)
Oyuncu tarafı `mobile/` klasöründe **Expo (React Native + TypeScript, expo-router)** uygulaması olarak da bulunur. Ekranlar: ana sayfa (alanlar ve koleksiyonlar), oyna (maç kurma), açık artırma, sonuç ve takas, Keşif Defteri, liderlik, geçmiş, giriş/kayıt, temalar. Veriler ve puanlama bilgisayardaki API sunucusundan gelir. Yönetici paneli web arayüzünde kalır.

1. Bir terminalde API sunucusunu başlatın (Bidnight klasöründe): `npm run dev`
2. Android Studio'da **Device Manager**'dan bir telefon modeli (emülatör) oluşturup başlatın.
3. İkinci bir terminalde:
   ```bash
   cd mobile
   npm install        # yalnızca ilk seferde (npm run kur zaten kurar)
   npx expo start
   ```
4. Terminalde **`a`** tuşuna basın: uygulama emülatörde açılır (ilk açılışta Expo Go otomatik kurulur). Terminalde çıkan QR kodu gerçek telefondaki Expo Go ile de okutabilirsiniz (telefon ve bilgisayar aynı Wi-Fi'de olmalı).

**Tek komut:** Tek terminal kullanmak isterseniz emülatör açıkken Bidnight klasöründe `npm run mobil:hepsi` yazın. API sunucusunu, web arayüzünü ve Expo'yu birlikte başlatır; uygulama emülatörde açılır, web arayüzü ve yönetici paneli http://localhost:5173 adresinde çalışır. Bu komut `npm run dev` ile aynı anda çalıştırılmaz (ikisi de 3001 portunu kullanır).

Notlar:
- Emülatör bilgisayara `10.0.2.2` adresiyle ulaşır, uygulama bunu kendisi seçer. Gerçek telefonda Expo'nun bilgisayar IP'si otomatik kullanılır. Elle vermek isterseniz: `EXPO_PUBLIC_API_URL=http://192.168.1.20:3001 npx expo start` (Windows PowerShell: `$env:EXPO_PUBLIC_API_URL="http://192.168.1.20:3001"; npx expo start`).
- Windows güvenlik duvarı 3001 portunu engellerse gerçek telefondan bağlanılamaz; emülatör etkilenmez.
- Tür denetimi: `npm run mobil:tsc`

## Testler
```bash
npm test             # sunucu (puanlama + API) ve istemci (açık artırma motoru + tema kontrastı) testleri
```

## Teknolojiler
| Katman | Teknoloji |
|---|---|
| Arayüz | React 19 + TypeScript (TSX), Vite, react-router-dom |
| Mobil | Expo (React Native) + TypeScript, expo-router, AsyncStorage |
| Sunucu | Node.js, Express 5, TypeScript (tsx) |
| Veritabanı | SQLite (better-sqlite3), 15 tablo |
| Güvenlik | bcryptjs (şifre özeti), jsonwebtoken (JWT) |
| Test | Vitest, node:test |
| Yazı tipleri | @fontsource (Inter, Press Start 2P, VT323, Cinzel, Cormorant SC, Special Elite, Bebas Neue) |

## Klasör yapısı
```
client/src
  pages/        sayfalar (Home, Setup, Auction, Result, Discoveries, Admin …)
  components/   CardView, CardImage, Layout, ortak arayüz parçaları
  game/         engine.ts (saf açık artırma motoru), bot.ts
  context/      AuthContext (oturum + tema), GameContext (maç kurulumu)
  services/     api.ts (tüm fetch çağrıları), images.ts
  themes/       themes.ts (6 tema × koyu/açık palet) + kontrast testi
server/src
  routes/       auth, catalog, matches, stats, admin
  services/     scoring.ts (saf puanlama), matchService.ts, repo.ts
  middleware/   auth.ts (JWT, rol kontrolü)
  seed/         15 koleksiyonun örnek verisi (alan > koleksiyon)
  db.ts         şema (15 tablo) ve bağlantı
```

## Veritabanı tabloları
`users`, `user_settings`, `categories`, `decks`, `criteria`, `cards`, `card_scores`, `relations`, `score_rules`, `matches`, `match_players`, `rounds`, `bids`, `swaps`, `discoveries`.

## Kaynaklar ve üçüncü taraf içerik
- Kütüphaneler: React, Vite, react-router-dom, Express, better-sqlite3, bcryptjs, jsonwebtoken, cors, dotenv, concurrently, Vitest, Expo, React Native, expo-router, @react-native-async-storage/async-storage, @fontsource paketleri (hepsi npm üzerinden).
- Kart resimleri: Riot Games Data Dragon (LoL ikonları), Steam mağaza görselleri, flagcdn.com (bayraklar), PokeAPI (Pokémon görselleri) ve valorant-api.com (ajan ikonları), yalnızca eğitim amaçlı gösterimdir. Oyun ve karakter adları ilgili hak sahiplerine aittir. Temalar Minecraft, Dark Souls, God of War, The Last of Us ve GTA 6 oyunlarının renk ve yazı havasından esinlenmiştir; logo, resim ya da oyun içeriği kullanılmamıştır.
- Kart puanları ve uyum kuralları örnek veridir; yönetici panelinden düzenlenebilir.
