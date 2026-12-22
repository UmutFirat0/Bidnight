import './env.ts';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { initSchema } from './db.ts';
import { seedIfEmpty } from './seed/index.ts';
import { applyImageRefs } from './seed/images.ts';
import { HttpError } from './middleware/auth.ts';
import authRoutes from './routes/auth.ts';
import catalogRoutes from './routes/catalog.ts';
import matchRoutes from './routes/matches.ts';
import statsRoutes from './routes/stats.ts';
import adminRoutes from './routes/admin.ts';

initSchema();
seedIfEmpty();
applyImageRefs();

export const app = express();
app.use(cors());
app.use(express.json({ limit: '200kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api', statsRoutes);
app.use('/api/admin', adminRoutes);

// Üretim modu: client/dist varsa arayüzü de bu sunucu sunar
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Bulunamadı.' });
});
// Merkezi hata yakalayıcı: beklenen hatalar anlaşılır mesajla, diğerleri 500 ile döner
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Beklenmeyen bir sunucu hatası oluştu.' });
});

const port = Number(process.env.PORT ?? 3001);
if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => console.log(`API hazır: http://localhost:${port}`));
}
