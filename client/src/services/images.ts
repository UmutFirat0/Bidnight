// Kart resimlerinin adresleri. Önce yerel kopya (npm run resimleri-indir), sonra CDN, olmazsa emoji.
import { useEffect, useState } from 'react';
import type { ImageKind } from '../types.ts';

let ddVersion: string | null = null;
let ddPromise: Promise<string> | null = null;
const FALLBACK_VERSION = '14.24.1';

/** Data Dragon'daki en güncel sürüm numarası (bir kez okunur). */
export function loadDdVersion(): Promise<string> {
  if (ddVersion) return Promise.resolve(ddVersion);
  ddPromise ??= fetch('https://ddragon.leagueoflegends.com/api/versions.json')
    .then((r) => r.json() as Promise<string[]>)
    .then((v) => (ddVersion = v[0] ?? FALLBACK_VERSION))
    .catch(() => (ddVersion = FALLBACK_VERSION));
  return ddPromise;
}

export function useDdVersion(enabled: boolean): string | null {
  const [v, setV] = useState<string | null>(ddVersion);
  useEffect(() => {
    if (enabled && !v) loadDdVersion().then(setV);
  }, [enabled, v]);
  return v;
}


/** Bayrak emojisinden bayrak kodu bulur (🇹🇷 -> tr, İngiltere bayrağı -> gb-eng). Bayrak değilse null. */
export function flagCode(emoji: string): string | null {
  const cps = Array.from(emoji).map((c) => c.codePointAt(0)!);
  if (cps.length === 2 && cps.every((c) => c >= 0x1f1e6 && c <= 0x1f1ff)) {
    return cps.map((c) => String.fromCharCode(c - 0x1f1e6 + 97)).join('');
  }
  if (cps[0] === 0x1f3f4) {
    const tags = cps.filter((c) => c >= 0xe0061 && c <= 0xe007a).map((c) => String.fromCharCode(c - 0xe0000)).join('');
    return tags.length > 2 ? `${tags.slice(0, 2)}-${tags.slice(2)}` : 'gb-eng';
  }
  return null;
}

let valoIcons: Record<string, string> | null = null;
let valoPromise: Promise<Record<string, string>> | null = null;
/** Valorant ajan adı -> ikon adresi (valorant-api.com, bir kez okunur). */
function loadValorant(): Promise<Record<string, string>> {
  if (valoIcons) return Promise.resolve(valoIcons);
  valoPromise ??= fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true')
    .then((r) => r.json() as Promise<{ data: { displayName: string; displayIcon: string }[] }>)
    .then((j) => (valoIcons = Object.fromEntries(j.data.map((a) => [a.displayName, a.displayIcon]))))
    .catch(() => (valoIcons = {}));
  return valoPromise;
}

export function useValorant(enabled: boolean): Record<string, string> | null {
  const [v, setV] = useState<Record<string, string> | null>(valoIcons);
  useEffect(() => {
    if (enabled && !v) loadValorant().then(setV);
  }, [enabled, v]);
  return v;
}


export function imageCandidates(kind: ImageKind, ref: string | null, version: string | null, emoji = '', valo: Record<string, string> | null = null): string[] {
  if (ref?.startsWith('poke:')) return [`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${ref.slice(5)}.png`];
  if (ref?.startsWith('wiki:')) ref = null; // eski veritabanlarında kalmış olabilir: yok say
  if (ref?.startsWith('valo:')) {
    const url = valo?.[ref.slice(5)];
    return url ? [url] : [];
  }
  if (!ref) {
    const code = flagCode(emoji);
    return code ? [`https://flagcdn.com/w160/${code}.png`] : [];
  }
  if (kind === 'ddragon') {
    return [`/img/ddragon/${ref}.png`, ...(version ? [`https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${ref}.png`] : [])];
  }
  if (kind === 'steam') {
    return [`/img/steam/${ref}.jpg`, `https://cdn.cloudflare.steamstatic.com/steam/apps/${ref}/header.jpg`];
  }
  return [];
}
