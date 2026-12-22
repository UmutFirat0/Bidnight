// Maç kurulumu: kurulum sayfasından oyun sayfasına taşınır (sayfa yenilenirse kurulum sayfasına döner).
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { CriterionKey } from '../types.ts';
import type { Personality } from '../game/bot.ts';

export interface GameSetup {
  deckId: number;
  mode: 'bot' | 'duo';
  criterionKey: CriterionKey;
  blind: boolean;
  swapLimit: number;
  name1: string;
  name2: string;
  personality: Personality;
}
const Ctx = createContext<{ setup: GameSetup | null; setSetup: (s: GameSetup | null) => void } | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [setup, setSetup] = useState<GameSetup | null>(null);
  return <Ctx.Provider value={{ setup, setSetup }}>{children}</Ctx.Provider>;
}
export function useGame() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useGame, GameProvider içinde kullanılmalı.');
  return v;
}
