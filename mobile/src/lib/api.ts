// Sunucu ile konuşan tek katman: tüm fetch çağrıları burada toplanır.
import { API_BASES } from '../lib/config';
import { KEYS, writeText } from '../lib/storage';
import type { Card, Category, DeckDetail, DiscoveryDeck, Match, MatchSummary, User } from '../types';

let token: string | null = null;
export const getToken = () => token;
export function setToken(t: string | null) {
  token = t;
  void writeText(KEYS.token, t);
}
/** Uygulama açılırken kayıtlı belirteci belleğe alır (yalnızca bellek, kayıt zaten yapılmış). */
export function restoreToken(t: string | null) {
  token = t;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let activeBase = 0;
export const currentBase = () => API_BASES[activeBase] ?? API_BASES[0];

/** Zaman aşımlı fetch: yanıt vermeyen adres uygulamayı bekletmesin. */
async function fetchWithTimeout(url: string, init: RequestInit, ms = 5000): Promise<Response> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctl.signal });
  } finally {
    clearTimeout(t);
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const init: RequestInit = {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
  let res: Response | null = null;
  // Önce bilinen çalışan adres, olmazsa diğer adaylar denenir
  const order = [activeBase, ...API_BASES.map((_, i) => i).filter((i) => i !== activeBase)];
  for (const i of order) {
    try {
      res = await fetchWithTimeout(`${API_BASES[i]}/api${url}`, init);
      activeBase = i;
      break;
    } catch { /* sıradaki adresi dene */ }
  }
  if (!res) throw new ApiError(0, `Sunucuya ulaşılamadı (${API_BASES.join(' veya ')}). Bilgisayarda "npm run dev" çalışıyor mu?`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'Bir hata oluştu.');
  return data as T;
}
const get = <T,>(u: string) => request<T>('GET', u);
const post = <T,>(u: string, b?: unknown) => request<T>('POST', u, b ?? {});
const put = <T,>(u: string, b?: unknown) => request<T>('PUT', u, b ?? {});

export interface MatchPayload {
  deckId: number; mode: 'bot' | 'duo'; criterionKey: string; blind: boolean; swapLimit: number; botPersonality: string | null;
  players: { seat: 1 | 2; name: string; isBot: boolean }[];
  rounds: { cardId: number; starterSeat: 1 | 2; winnerSeat: 1 | 2; price: number; outcome: string; bids: { seat: 1 | 2; amount: number }[] }[];
}

export const api = {
  register: (username: string, password: string) => post<{ token: string; user: User }>('/auth/register', { username, password }),
  login: (username: string, password: string) => post<{ token: string; user: User }>('/auth/login', { username, password }),
  me: () => get<{ user: User }>('/auth/me'),
  saveSettings: (theme: string, palette: number) => put<{ user: User }>('/auth/settings', { theme, palette }),
  catalog: () => get<{ categories: Category[] }>('/catalog'),
  deck: (id: number) => get<{ deck: DeckDetail; cards: Card[] }>(`/decks/${id}`),
  createMatch: (p: MatchPayload) => post<{ id: number; newDiscoveries: number[]; match: Match }>('/matches', p),
  match: (id: number) => get<{ match: Match }>(`/matches/${id}`),
  swap: (id: number, takeCardId: number, giveCardId: number) => post<{ match: Match }>(`/matches/${id}/swap`, { takeCardId, giveCardId }),
  myMatches: () => get<{ matches: MatchSummary[] }>('/matches'),
  leaderboard: () => get<{ players: any[]; rosters: any[] }>('/leaderboard'),
  discoveries: () => get<{ decks: DiscoveryDeck[] }>('/discoveries'),
};
