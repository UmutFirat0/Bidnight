import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.ts';
import { HttpError, requireAuth, signToken, type AuthUser } from '../middleware/auth.ts';

export const THEMES = ['orijinal', 'minecraft', 'dark-souls', 'god-of-war', 'the-last-of-us', 'gta-6'];
const router = Router();

function publicUser(id: number) {
  return db
    .prepare(
      `SELECT u.id, u.username, u.role, COALESCE(s.theme, 'orijinal') AS theme, COALESCE(s.palette, 0) AS palette
       FROM users u LEFT JOIN user_settings s ON s.user_id = u.id WHERE u.id = ?`,
    )
    .get(id) as { id: number; username: string; role: 'user' | 'admin'; theme: string; palette: number };
}

router.post('/register', (req, res) => {
  const username = String(req.body?.username ?? '').trim();
  const password = String(req.body?.password ?? '');
  if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(username)) throw new HttpError(400, 'Kullanıcı adı 3-20 karakter olmalı (harf, rakam, _ . -).');
  if (password.length < 6) throw new HttpError(400, 'Şifre en az 6 karakter olmalı.');
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) throw new HttpError(409, 'Bu kullanıcı adı alınmış.');

  // Sisteme ilk kayıt olan kullanıcı yönetici olur (şifre dosyalara yazılmaz)
  const isFirst = (db.prepare('SELECT COUNT(*) n FROM users').get() as { n: number }).n === 0;
  const info = db
    .prepare('INSERT INTO users (username, password_hash, role) VALUES (?,?,?)')
    .run(username, bcrypt.hashSync(password, 10), isFirst ? 'admin' : 'user');
  db.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(info.lastInsertRowid);
  const user = publicUser(Number(info.lastInsertRowid));
  res.status(201).json({ token: signToken(user as AuthUser), user });
});

router.post('/login', (req, res) => {
  const username = String(req.body?.username ?? '').trim();
  const password = String(req.body?.password ?? '');
  const row = db.prepare('SELECT id, password_hash FROM users WHERE username = ?').get(username) as
    | { id: number; password_hash: string }
    | undefined;
  if (!row || !bcrypt.compareSync(password, row.password_hash)) throw new HttpError(401, 'Kullanıcı adı veya şifre hatalı.');
  const user = publicUser(row.id);
  res.json({ token: signToken(user as AuthUser), user });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user!.id) });
});

router.put('/settings', requireAuth, (req, res) => {
  const theme = String(req.body?.theme ?? 'orijinal');
  const palette = Number(req.body?.palette ?? 0);
  if (!THEMES.includes(theme)) throw new HttpError(400, 'Geçersiz tema.');
  if (!Number.isInteger(palette) || palette < 0 || palette > 1) throw new HttpError(400, 'Geçersiz palet.');
  db.prepare(
    `INSERT INTO user_settings (user_id, theme, palette) VALUES (?,?,?)
     ON CONFLICT(user_id) DO UPDATE SET theme = excluded.theme, palette = excluded.palette`,
  ).run(req.user!.id, theme, palette);
  res.json({ user: publicUser(req.user!.id) });
});

export default router;
