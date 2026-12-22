import { Link } from 'react-router-dom';

export default function HowTo() {
  return (
    <div className="stack">
      <h1>Nasıl Oynanır?</h1>
      <div className="grid cols-2">
        <section className="panel">
          <h2>🔨 Açık artırma</h2>
          <ol>
            <li>İki oyuncunun da <b>20 TL</b> bütçesi var. Amaç, 10 tur sonunda <b>5 kartlık</b> en güçlü kadroyu kurmak.</li>
            <li>Her turda rastgele bir kart açılır. Turu sırayla 1. ve 2. oyuncu başlatır ve <b>en az 1 TL</b> açılış teklifi verir.</li>
            <li>Sıradaki oyuncu fiyatı <b>1 TL artırır</b> ya da <b>"Alsın!"</b> der. "Alsın" denirse kartı son teklifi veren, o fiyata alır.</li>
            <li>Bir oyuncunun parası biterse diğeri kartı <b>1 TL'ye alır</b> ya da <b>rakibine bırakır</b> (0 TL).</li>
            <li>İkisinin de parası biterse kartlar sırayla, sistem tarafından dağıtılır.</li>
          </ol>
          <h3>⌨️ Tuşlar</h3>
          <p><kbd>↑</kbd> <kbd>↓</kbd> fiyatı artır / azalt · <kbd>Enter</kbd> teklif ver · <kbd>Boşluk</kbd> veya <kbd>A</kbd> "Alsın!" · <kbd>1</kbd> / <kbd>2</kbd> alma-bırakma kararı. Fare ile de oynayabilirsin.</p>
        </section>
        <section className="panel">
          <h2>🧮 Puan nasıl hesaplanır?</h2>
          <ul>
            <li><b>Kart puanı:</b> seçtiğin ölçüte göre (ör. Oyun Gücü / Hikâye / Karma) kartın puanı.</li>
            <li><b>Kelepir bonusu:</b> kartı adil fiyatından ucuza aldıysan artı, pahalıya aldıysan eksi.</li>
            <li><b>Uyum ✨ / Uyumsuzluk 💥:</b> kadrodaki kartlar arasındaki gizli bağlar. Aynı bölgeden şampiyonlar, klasik yemek ikilileri bonus; eski düşmanlar ceza getirir.</li>
            <li><b>Çeşitlilik:</b> kadrondaki her farklı tür/rol için küçük bonus.</li>
            <li><b>Artan bütçe:</b> kalan her 1 TL puan getirir.</li>
          </ul>
          <h3>🕶️ Kör mod</h3>
          <p>Açılırsa kart puanları gizlenir; sadece sezgin ve bilgin kalır.</p>
          <h3>🔄 Takas</h3>
          <p>Maç bitince kaybeden, hakkı varsa kazananın kadrosundan bedavaya bir kart alır ve kendi kartlarından birini verir. Puanlar yeniden hesaplanır.</p>
        </section>
      </div>
      <section className="panel">
        <h2>📖 Keşif Defteri</h2>
        <p>Uyum ve uyumsuzluk kuralları başta gizlidir. Hesabınla oynarken bir kuralı tetiklediğinde defterine kaydedilir ve ana sayfada görünür. Hepsini keşfedebilir misin?</p>
        <Link to="/oyun/kur" className="btn primary">Hemen dene</Link>
      </section>
    </div>
  );
}
