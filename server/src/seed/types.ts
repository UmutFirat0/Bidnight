// Örnek veri (seed) tipleri. Tüm puanlar "örnek veri"dir; yönetici panelinden düzenlenebilir.
export interface SeedCard {
  name: string;
  emoji: string;
  ref: string | null; // resim kaynağı: Data Dragon kimliği, Steam appid ya da null
  group: string; // tür / rol / menü türü / kıta
  faction: string; // bölge / yapımcı / mutfak
  s1: number; // 1. ölçüt puanı (0-100)
  s2: number; // 2. ölçüt puanı (0-100)
  sub?: string;
}
export interface SeedRelation {
  field: 'faction' | 'group' | 'card';
  a: string;
  b: string;
  type: 'synergy' | 'conflict';
  bonus: number;
  title: string;
  reason: string;
}
export interface SeedDeck {
  slug: string;
  category: string;
  name: string;
  emoji: string;
  description: string;
  imageKind: 'emoji' | 'ddragon' | 'steam';
  groupLabel: string;
  factionLabel: string;
  criteria: [string, string];
  cards: SeedCard[];
  relations: SeedRelation[];
}
export const card = (
  name: string, emoji: string, ref: string | null, group: string, faction: string, s1: number, s2: number, sub = '',
): SeedCard => ({ name, emoji, ref, group, faction, s1, s2, sub });
export const rel = (
  field: SeedRelation['field'], a: string, b: string, type: SeedRelation['type'], bonus: number, title: string, reason: string,
): SeedRelation => ({ field, a, b, type, bonus, title, reason });
