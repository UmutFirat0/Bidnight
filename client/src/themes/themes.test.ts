import { describe, expect, it } from 'vitest';
import { contrast, THEMES } from './themes.ts';

// Her palet okunabilirlik kurallarını sağlamalı (WCAG: metin 4.5, arayüz bileşeni 3)
describe('tema paletleri kontrastı', () => {
  for (const theme of THEMES) {
    theme.palettes.forEach((p, i) => {
      it(`${theme.name} / ${p.name}`, () => {
        const fails: string[] = [];
        const need = (label: string, ratio: number, min: number) => {
          if (ratio < min) fails.push(`${label}: ${ratio.toFixed(2)} < ${min}`);
        };
        need('yazı/zemin', contrast(p.text, p.bg), 4.5);
        need('yazı/yüzey', contrast(p.text, p.surface), 4.5);
        need('yazı/yüzey2', contrast(p.text, p.surface2), 4.5);
        need('soluk/zemin', contrast(p.muted, p.bg), 4.5);
        need('soluk/yüzey', contrast(p.muted, p.surface), 4.5);
        need('soluk/yüzey2', contrast(p.muted, p.surface2), 4.5);
        need('düğme yazısı', contrast(p.onPrimary, p.primary), 4.5);
        need('vurgu/yüzey', contrast(p.primary, p.surface), 3);
        need('ikincil/yüzey', contrast(p.accent, p.surface), 3);
        need('iyi/yüzey', contrast(p.good, p.surface), 3);
        need('kötü/yüzey', contrast(p.bad, p.surface), 3);
        expect(fails, `${theme.key}#${i}`).toEqual([]);
      });
    });
  }
});
