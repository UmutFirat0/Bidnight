import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db.ts';

const SECRET = process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16 ? process.env.JWT_SECRET : 'gelistirme-icin-gecici-anahtar';
if (SECRET === 'gelistirme-icin-gecici-anahtar') {
  console.warn('[uyarı] .env içinde JWT_SECRET tanımlı değil. Geçici anahtar kullanılıyor (sadece geliştirme için).');
}

export interface AuthUser {
  id: number;
  username: string;
  role: 'user' | 'admin';
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export const signToken = (user: AuthUser): string =>
  jwt.sign({ id: user.id, username: user.username, role: user.role }, SECRET, { expiresIn: '7d' });

function readUser(req: Request): AuthUser | undefined {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return undefined;
  try {
    const payload = jwt.verify(header.slice(7), SECRET) as AuthUser;
    // Rol değişmiş ya da kullanıcı silinmiş olabilir: veritabanından doğrula
    const row = db.prepare('SELECT id, username, role FROM users WHERE id = ?').get(payload.id) as AuthUser | undefined;
    return row;
  } catch {
    return undefined;
  }
}

/** Giriş yapılmışsa req.user doldurulur, yapılmamışsa misafir olarak devam eder. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  req.user = readUser(req);
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  req.user = readUser(req);
  if (!req.user) {
    res.status(401).json({ error: 'Bu işlem için giriş yapmalısınız.' });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  req.user = readUser(req);
  if (!req.user) {
    res.status(401).json({ error: 'Bu işlem için giriş yapmalısınız.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Bu işlem sadece yöneticiler içindir.' });
    return;
  }
  next();
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
