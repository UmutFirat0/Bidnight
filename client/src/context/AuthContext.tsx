import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, getToken, setToken } from '../services/api.ts';
import { applyTheme, DEFAULT_THEME } from '../themes/themes.ts';
import type { User } from '../types.ts';

interface AuthValue {
  user: User | null;
  ready: boolean;
  theme: string;
  palette: number;
  login: (u: string, p: string) => Promise<void>;
  register: (u: string, p: string) => Promise<void>;
  logout: () => void;
  chooseTheme: (theme: string, palette: number) => void;
}
const Ctx = createContext<AuthValue | null>(null);
const LS_THEME = 'bidnight_theme';

function readLocalTheme(): { theme: string; palette: number } {
  try {
    const v = JSON.parse(localStorage.getItem(LS_THEME) ?? '');
    if (typeof v.theme === 'string' && Number.isInteger(v.palette)) return v;
  } catch { /* geçersiz kayıt: varsayılana dön */ }
  return { theme: DEFAULT_THEME, palette: 0 };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [look, setLook] = useState(readLocalTheme);

  useEffect(() => applyTheme(look.theme, look.palette), [look]);

  useEffect(() => {
    if (!getToken()) { setReady(true); return; }
    api.me()
      .then(({ user }) => { setUser(user); setLook({ theme: user.theme, palette: user.palette }); })
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  const accept = useCallback((token: string, u: User) => {
    setToken(token);
    setUser(u);
    setLook({ theme: u.theme, palette: u.palette });
  }, []);

  const value = useMemo<AuthValue>(() => ({
    user, ready, theme: look.theme, palette: look.palette,
    login: async (u, p) => { const r = await api.login(u, p); accept(r.token, r.user); },
    register: async (u, p) => {
      const r = await api.register(u, p);
      setToken(r.token);
      setUser(r.user);
      // Kayıttan önce seçilen görünüm hesaba taşınır
      const saved = await api.saveSettings(look.theme, look.palette).catch(() => null);
      if (saved) setUser(saved.user);
    },
    logout: () => { setToken(null); setUser(null); },
    chooseTheme: (theme, palette) => {
      setLook({ theme, palette });
      localStorage.setItem(LS_THEME, JSON.stringify({ theme, palette }));
      if (getToken()) api.saveSettings(theme, palette).catch(() => {});
    },
  }), [user, ready, look, accept]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth, AuthProvider içinde kullanılmalı.');
  return v;
}
