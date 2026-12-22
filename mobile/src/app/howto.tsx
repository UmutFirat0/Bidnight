// Oyunun kuralları.
import { router } from 'expo-router';
import { Btn, Panel, Screen, T } from '../components/ui';

export default function HowTo() {
  return (
    <Screen>
      <Panel>
        <T v="h2">🔨 Açık artırma</T>
        <T>1. İki oyuncunun da 20 TL bütçesi var. Amaç, 10 tur sonunda 5 kartlık en güçlü kadroyu kurmak.</T>
        <T>2. Her turda rastgele bir kart açılır. Turu sırayla 1. ve 2. oyuncu başlatır ve en az 1 TL açılış teklifi verir.</T>
        <T>3. Sıradaki oyuncu fiyatı 1 TL artırır ya da "Alsın!" der. "Alsın" denirse kartı son teklifi veren, o fiyata alır.</T>
        <T>4. Bir oyuncunun parası biterse diğeri kartı 1 TL'ye alır ya da rakibine bırakır (0 TL).</T>
        <T>5. İkisinin de parası biterse kartlar sırayla, sistem tarafından dağıtılır.</T>
      </Panel>
      <Panel>
        <T v="h2">🧮 Puan nasıl hesaplanır?</T>
        <T>• Kart puanı: seçtiğin ölçüte göre kartın puanı.</T>
        <T>• Kelepir bonusu: kartı adil fiyatından ucuza aldıysan artı, pahalıya aldıysan eksi.</T>
        <T>• Uyum ✨ / Uyumsuzluk 💥: kadrodaki kartlar arasındaki gizli bağlar.</T>
        <T>• Çeşitlilik: kadrondaki her farklı tür/rol için küçük bonus.</T>
        <T>• Artan bütçe: kalan her 1 TL puan getirir.</T>
      </Panel>
      <Panel>
        <T v="h2">🕶️ Kör mod ve 🔄 Takas</T>
        <T>Kör modda kart puanları gizlenir. Maç bitince kaybeden, hakkı varsa kazananın kadrosundan bedavaya bir kart alır ve kendi kartlarından birini verir; puanlar yeniden hesaplanır.</T>
      </Panel>
      <Panel>
        <T v="h2">📖 Keşif Defteri</T>
        <T>Uyum ve uyumsuzluk kuralları başta gizlidir. Hesabınla oynarken bir kuralı tetiklediğinde defterine kaydedilir.</T>
      </Panel>
      <Btn kind="primary" label="Hemen dene" onPress={() => router.navigate('/play')} />
    </Screen>
  );
}
