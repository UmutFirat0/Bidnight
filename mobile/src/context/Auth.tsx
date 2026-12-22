// Oturum (kullanıcı) ve görünüm (tema + koyu/açık mod) durumu.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, restoreToken, setToken } from '../lib/api';
import { KEYS, readJson, readText, writeJson } from '../lib/storage';
import { DEFAULT_THEME, findTheme, type Palette } from '../theme/themes';
import type { User } from '../types';

interface AuthValue {
  user: User | null;
  ready: boolean;
  theme: string;
  palette: number;
  colors: Palette;
  login: (u: string, p: string) => Promise<void>;
  register: (u: string, p: string) => Promise<void>;
  logout: () => void;
  chooseTheme: (theme: string, palette: number) => void;
}
const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [look, setLook] = useState({ theme: DEFAULT_THEME, palette: 0 });

  // Açılışta kayıtlı tema ve oturumu geri yükle
  useEffect(() => {
    (async () => {
      const saved = await readJson<{ theme: string; palette: number }>(KEYS.theme);
      if (saved && typeof saved.theme === 'string') setLook({ theme: saved.theme, palette: saved.palette === 1 ? 1 : 0 });
      const token = await readText(KEYS.token);
      if (token) {
        restoreToken(token);
        try {
          const { user: u } = await api.me();
          setUser(u);
          setLook({ theme: u.theme, palette: u.palette });
        } catch {
          setToken(null);
        }
      }
      setReady(true);
    })();
  }, []);

  const accept = useCallback((token: string, u: User) => {
    setToken(token);
    setUser(u);
    setLook({ theme: u.theme, palette: u.palette });
  }, []);

  const value = useMemo<AuthValue>(() => ({
    user, ready, theme: look.theme, palette: look.palette,
    colors: findTheme(look.theme).palettes[look.palette === 1 ? 1 : 0],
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
      void writeJson(KEYS.theme, { theme, palette });
      api.saveSettings(theme, palette).catch(() => {});
    },
  }), [user, ready, look, accept]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth, AuthProvider içinde kullanılmalı.');
  return v;
}
