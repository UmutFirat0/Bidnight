// Sunucu ile konuşan tek katman: tüm fetch çağrıları burada toplanır.
import type { Card, Category, DeckDetail, DiscoveryDeck, Match, MatchSummary, User } from '../types.ts';

const TOKEN_KEY = 'bidnight_token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string | null) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Tarayıcıda '/api' (Vite proxy). Android uygulamasında .env.android içindeki adres (emülatörden bilgisayar: 10.0.2.2).
const API_BASE = '';

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${url}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Sunucuya ulaşılamadı. "npm run dev" ile API sunucusunun çalıştığından emin olun.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'Bir hata oluştu.');
  return data as T;
}
const get = <T,>(u: string) => request<T>('GET', u);
const post = <T,>(u: string, b?: unknown) => request<T>('POST', u, b ?? {});
const put = <T,>(u: string, b?: unknown) => request<T>('PUT', u, b ?? {});
const del = <T,>(u: string) => request<T>('DELETE', u);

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
  admin: {
    stats: () => get<any>('/admin/stats'),
    categories: () => get<{ categories: { id: number; name: string; emoji: string }[] }>('/admin/categories'),
    decks: () => get<{ decks: any[] }>('/admin/decks'),
    saveDeck: (id: number | null, b: unknown) => (id ? put(`/admin/decks/${id}`, b) : post('/admin/decks', b)),
    deleteDeck: (id: number) => del(`/admin/decks/${id}`),
    cards: (deckId: number) => get<{ cards: Card[] }>(`/admin/decks/${deckId}/cards`),
    saveCard: (deckId: number, id: number | null, b: unknown) => (id ? put(`/admin/cards/${id}`, b) : post(`/admin/decks/${deckId}/cards`, b)),
    deleteCard: (id: number) => del(`/admin/cards/${id}`),
    relations: (deckId: number) => get<{ relations: any[] }>(`/admin/decks/${deckId}/relations`),
    saveRelation: (deckId: number, id: number | null, b: unknown) => (id ? put(`/admin/relations/${id}`, b) : post(`/admin/decks/${deckId}/relations`, b)),
    deleteRelation: (id: number) => del(`/admin/relations/${id}`),
    rules: () => get<{ rules: { key: string; value: number; label: string }[] }>('/admin/rules'),
    saveRule: (key: string, value: number) => put(`/admin/rules/${key}`, { value }),
    users: () => get<{ users: any[] }>('/admin/users'),
    setRole: (id: number, role: string) => put(`/admin/users/${id}/role`, { role }),
    deleteUser: (id: number) => del(`/admin/users/${id}`),
  },
};
