// Tema sistemi: her temanın koyu ve açık olmak üzere 2 renk paleti var. Renkler CSS değişkenleri olarak uygulanır.
export interface Palette {
  name: string;
  bg: string; // sayfa arka planı
  surface: string; // panel / kart yüzeyi
  surface2: string; // girdi, vurgulu alan
  text: string;
  muted: string;
  primary: string; // ana vurgu / düğme
  onPrimary: string; // ana vurgu üstündeki yazı
  accent: string; // ikincil vurgu
  good: string;
  bad: string;
  border: string;
}
export interface Theme {
  key: string;
  name: string;
  tagline: string;
  /** [koyu mod, açık mod] */
  palettes: [Palette, Palette];
}

/** palette değeri: 0 = koyu mod, 1 = açık mod */
export const MODE_LABELS = ['Koyu mod', 'Açık mod'] as const;

export const THEMES: Theme[] = [
  {
    key: 'orijinal',
    name: 'Orijinal',
    tagline: 'Sade, modern ve göz yormayan klasik görünüm.',
    palettes: [
      { name: 'Gece Mavisi', bg: '#0e1120', surface: '#171b30', surface2: '#222845', text: '#eceffd', muted: '#a4acd6', primary: '#7b88ff', onPrimary: '#0b0e24', accent: '#ffcf5c', good: '#4ade80', bad: '#ff7a8a', border: '#343b66' },
      { name: 'Gün Doğumu', bg: '#fff7ed', surface: '#ffffff', surface2: '#ffedd5', text: '#2b1a0c', muted: '#6e5640', primary: '#c2410c', onPrimary: '#ffffff', accent: '#0f766e', good: '#15803d', bad: '#b91c1c', border: '#e7c9a8' },
    ],
  },
  {
    key: 'minecraft',
    name: 'Minecraft',
    tagline: 'Piksel piksel, küp küp: çimen, toprak ve kalın çerçeveler.',
    palettes: [
      { name: 'Gece Çimeni', bg: '#1d2b17', surface: '#3b2a1b', surface2: '#4d3924', text: '#f3f9e6', muted: '#c9d6a8', primary: '#6fcf4a', onPrimary: '#0d1a07', accent: '#f6c945', good: '#8ae56a', bad: '#ff8a7a', border: '#0f0a05' },
      { name: 'Gündüz Ovası', bg: '#b9e08a', surface: '#efe2c2', surface2: '#dcc99b', text: '#1c1409', muted: '#4b3d22', primary: '#2f7d12', onPrimary: '#ffffff', accent: '#8a5200', good: '#1d6f1d', bad: '#a8231b', border: '#2a1d0e' },
    ],
  },
  {
    key: 'dark-souls',
    name: 'Dark Souls',
    tagline: 'Kül, ateş ve kararlılık: ateş başında dinlenen bir şövalye.',
    palettes: [
      { name: 'Ateş Başı', bg: '#0c0b0a', surface: '#1a1816', surface2: '#26231f', text: '#e6dfd0', muted: '#aba28f', primary: '#e08a35', onPrimary: '#150a02', accent: '#cdb77f', good: '#93c47d', bad: '#e0705f', border: '#4a4237' },
      { name: 'Kül Sabahı', bg: '#e4ded2', surface: '#f4efe5', surface2: '#d9d1c0', text: '#1d1a15', muted: '#51493c', primary: '#8f4408', onPrimary: '#ffffff', accent: '#5a4f28', good: '#2d6823', bad: '#a32a1e', border: '#8a7f6a' },
    ],
  },
  {
    key: 'god-of-war',
    name: 'God of War',
    tagline: 'Kazınmış harfler, kan kırmızısı ve kemik beyazı: İskandinav öfkesi.',
    palettes: [
      { name: 'Spartalı Kızılı', bg: '#120808', surface: '#211111', surface2: '#311a19', text: '#f4eadf', muted: '#cdb3a3', primary: '#e24545', onPrimary: '#1a0505', accent: '#dccba0', good: '#93c47d', bad: '#ff8f80', border: '#5c2b25' },
      { name: 'Midgard Karı', bg: '#e6ebee', surface: '#f7f9fa', surface2: '#d3dce2', text: '#14191d', muted: '#43525d', primary: '#a31616', onPrimary: '#ffffff', accent: '#33566f', good: '#2b6638', bad: '#a31616', border: '#8fa0ad' },
    ],
  },
  {
    key: 'the-last-of-us',
    name: 'The Last of Us',
    tagline: 'Doğanın geri aldığı şehir: yosun, pas ve eski daktilo yazısı.',
    palettes: [
      { name: 'Yosunlu Harabe', bg: '#0f140f', surface: '#1a211a', surface2: '#273026', text: '#e9eadb', muted: '#adb89e', primary: '#a3c25f', onPrimary: '#0e1507', accent: '#dba947', good: '#93d37e', bad: '#e57a62', border: '#434f3a' },
      { name: 'Sararmış Kâğıt', bg: '#ddd8c2', surface: '#efebd8', surface2: '#d0cab0', text: '#1b1d14', muted: '#4a4e38', primary: '#476318', onPrimary: '#ffffff', accent: '#82450f', good: '#2c6622', bad: '#a0311d', border: '#8f8a6e' },
    ],
  },
  {
    key: 'gta-6',
    name: 'GTA 6',
    tagline: 'Neon pembe, gün batımı turuncusu ve Vice City gecesi.',
    palettes: [
      { name: 'Vice Gecesi', bg: '#10051f', surface: '#1e0b38', surface2: '#2e1553', text: '#fff1f7', muted: '#d7b8ea', primary: '#ff4fa3', onPrimary: '#1a0010', accent: '#ffb347', good: '#2ee6d6', bad: '#ff8f80', border: '#6b2b8f' },
      { name: 'Vice Gündüzü', bg: '#ffe8f2', surface: '#ffffff', surface2: '#ffd7ea', text: '#2a0a2e', muted: '#664170', primary: '#bf1478', onPrimary: '#ffffff', accent: '#b85200', good: '#0a7467', bad: '#b3261e', border: '#e3a0c4' },
    ],
  },
];

export const DEFAULT_THEME = 'orijinal';

export function findTheme(key: string): Theme {
  return THEMES.find((t) => t.key === key) ?? THEMES[0];
}

/** Seçilen tema ve paleti <html> öğesine CSS değişkeni olarak uygular. */
export function applyTheme(themeKey: string, paletteIndex: number): void {
  const theme = findTheme(themeKey);
  const p = theme.palettes[Math.min(Math.max(paletteIndex, 0), 1)];
  const root = document.documentElement;
  root.dataset.theme = theme.key;
  const vars: Record<string, string> = {
    '--bg': p.bg, '--surface': p.surface, '--surface2': p.surface2, '--text': p.text, '--muted': p.muted,
    '--primary': p.primary, '--on-primary': p.onPrimary, '--accent': p.accent, '--good': p.good, '--bad': p.bad, '--border': p.border,
    '--on-bad': contrast('#ffffff', p.bad) >= contrast('#14080a', p.bad) ? '#ffffff' : '#14080a',
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
}

// ---- Kontrast hesabı (WCAG 2.1) ----
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
