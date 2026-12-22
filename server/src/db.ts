// Veritabanı bağlantısı ve şema (SQLite - better-sqlite3)
import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import { SERVER_DIR } from './env.ts';

const configured = process.env.DB_FILE || './data/bidnight.sqlite';
// Göreli yollar server klasörüne göre çözülür (hangi klasörden başlatılırsa başlatılsın aynı dosya)
const dbFile = configured === ':memory:' ? configured : path.resolve(SERVER_DIR, configured);
if (dbFile !== ':memory:') fs.mkdirSync(path.dirname(dbFile), { recursive: true });

export const db = new Database(dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS user_settings (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'orijinal',
  palette INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  emoji TEXT NOT NULL DEFAULT '🎲',
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS decks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '🃏',
  description TEXT NOT NULL DEFAULT '',
  image_kind TEXT NOT NULL DEFAULT 'emoji' CHECK (image_kind IN ('emoji','ddragon','steam')),
  group_label TEXT NOT NULL DEFAULT 'Tür',
  faction_label TEXT NOT NULL DEFAULT 'Grup',
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS criteria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id INTEGER NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
  key TEXT NOT NULL CHECK (key IN ('c1','c2')),
  name TEXT NOT NULL,
  UNIQUE (deck_id, key)
);
CREATE TABLE IF NOT EXISTS cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id INTEGER NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  emoji TEXT NOT NULL DEFAULT '🃏',
  image_ref TEXT,
  group_tag TEXT NOT NULL DEFAULT '',
  faction_tag TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_cards_deck ON cards(deck_id);
CREATE TABLE IF NOT EXISTS card_scores (
  card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  criterion_id INTEGER NOT NULL REFERENCES criteria(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  PRIMARY KEY (card_id, criterion_id)
);
CREATE TABLE IF NOT EXISTS relations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id INTEGER NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
  field TEXT NOT NULL CHECK (field IN ('faction','group','card')),
  a TEXT NOT NULL,
  b TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('synergy','conflict')),
  bonus INTEGER NOT NULL CHECK (bonus BETWEEN 1 AND 20),
  title TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_relations_deck ON relations(deck_id);
CREATE TABLE IF NOT EXISTS score_rules (
  key TEXT PRIMARY KEY,
  value REAL NOT NULL,
  label TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id INTEGER NOT NULL REFERENCES decks(id),
  owner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  mode TEXT NOT NULL CHECK (mode IN ('bot','duo')),
  criterion_key TEXT NOT NULL CHECK (criterion_key IN ('c1','c2','karma')),
  blind INTEGER NOT NULL DEFAULT 0,
  swap_limit INTEGER NOT NULL DEFAULT 1,
  swaps_used INTEGER NOT NULL DEFAULT 0,
  bot_personality TEXT,
  winner_seat INTEGER,
  rematch_winner_seat INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS match_players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  seat INTEGER NOT NULL CHECK (seat IN (1,2)),
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  is_bot INTEGER NOT NULL DEFAULT 0,
  budget_left INTEGER NOT NULL DEFAULT 0,
  total_score REAL NOT NULL DEFAULT 0,
  breakdown TEXT NOT NULL DEFAULT '{}',
  rematch_score REAL,
  rematch_breakdown TEXT,
  UNIQUE (match_id, seat)
);
CREATE TABLE IF NOT EXISTS rounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  round_no INTEGER NOT NULL,
  card_id INTEGER NOT NULL REFERENCES cards(id),
  starter_seat INTEGER NOT NULL,
  winner_seat INTEGER NOT NULL,
  price INTEGER NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('alsin','alindi','birakildi','sistem')),
  UNIQUE (match_id, round_no)
);
CREATE TABLE IF NOT EXISTS bids (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id INTEGER NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  bid_no INTEGER NOT NULL,
  seat INTEGER NOT NULL,
  amount INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS swaps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  taker_seat INTEGER NOT NULL,
  card_in INTEGER NOT NULL REFERENCES cards(id),
  card_out INTEGER NOT NULL REFERENCES cards(id)
);
CREATE TABLE IF NOT EXISTS discoveries (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  relation_id INTEGER NOT NULL REFERENCES relations(id) ON DELETE CASCADE,
  match_id INTEGER REFERENCES matches(id) ON DELETE SET NULL,
  discovered_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, relation_id)
);
`;

export function initSchema(): void {
  db.exec(SCHEMA);
}
