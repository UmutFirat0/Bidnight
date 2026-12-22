// Kart resimlerini internetten indirip client/public/img altına kaydeder (çevrimdışı demo için).
// Kullanım: önce "npm run dev" ile API'yi başlatın, başka bir terminalde: npm run resimleri-indir
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API = process.env.API_URL ?? 'http://localhost:3001/api';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../client/public/img');

const json = async (url: string): Promise<any> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
};

async function download(url: string, file: string): Promise<string> {
  try {
    await fs.access(file);
    return 'var'; // zaten indirilmiş
  } catch { /* indirilecek */ }
  const res = await fetch(url);
  if (!res.ok) return `hata ${res.status}`;
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
  return 'ok';
}

type Sonuc = { name: string; status: string };
async function pool(tasks: Array<() => Promise<Sonuc>>, size = 6): Promise<Sonuc[]> {
  const results: Sonuc[] = [];
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (i < tasks.length) {
      const t = tasks[i++];
      results.push(await t());
    }
  }));
  return results;
}

async function main() {
  const { categories } = await json(`${API}/catalog`);
  const decks = categories.flatMap((c: any) => c.decks).filter((d: any) => d.imageKind !== 'emoji');
  let version: string | null = null;
  const jobs: Array<() => Promise<Sonuc>> = [];
  for (const d of decks) {
    const { cards } = await json(`${API}/decks/${d.id}`);
    if (d.imageKind === 'ddragon' && !version) version = (await json('https://ddragon.leagueoflegends.com/api/versions.json'))[0];
    for (const c of cards.filter((x: any) => x.imageRef)) {
      const [url, file]: [string, string] = d.imageKind === 'ddragon'
        ? [`https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${c.imageRef}.png`, path.join(OUT, 'ddragon', `${c.imageRef}.png`)]
        : [`https://cdn.cloudflare.steamstatic.com/steam/apps/${c.imageRef}/header.jpg`, path.join(OUT, 'steam', `${c.imageRef}.jpg`)];
      jobs.push(async () => ({ name: c.name, status: await download(url, file).catch((e: Error) => `hata ${e.message}`) }));
    }
  }
  console.log(`${jobs.length} resim kontrol ediliyor...`);
  const done = await pool(jobs);
  const fail = done.filter((r) => r.status.startsWith('hata'));
  console.log(`Tamam: ${done.length - fail.length} resim hazır, ${fail.length} hata.`);
  for (const f of fail) console.log(` - ${f.name}: ${f.status} (arayüz bu kart için emoji gösterir)`);
}

main().catch((e: Error) => {
  console.error(`Hata: ${e.message}. API'nin açık (npm run dev) ve internetin bağlı olduğundan emin olun.`);
  process.exit(1);
});
