import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Geliştirme sırasında /api isteklerini Node sunucusuna (3001) yönlendirir
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
