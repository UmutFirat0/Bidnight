// Ortam değişkenleri: önce proje kökündeki .env, sonra (varsa) server/.env okunur.
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_DIR = path.resolve(here, '..');
dotenv.config({ path: path.resolve(SERVER_DIR, '../.env'), quiet: true });
dotenv.config({ path: path.resolve(SERVER_DIR, '.env'), quiet: true });
