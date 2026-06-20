import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB = path.join(__dirname, '..', 'db.json');
const DB_PATH = process.env.VERCEL ? path.join('/tmp', 'mindcode-db.json') : LOCAL_DB;

let cache = null;
let cacheTime = 0;
const CACHE_TTL_MS = 3000;

function ensureDb() {
  if (process.env.VERCEL && !fs.existsSync(DB_PATH)) {
    const seed = fs.existsSync(LOCAL_DB) ? fs.readFileSync(LOCAL_DB, 'utf8') : '[]';
    fs.writeFileSync(DB_PATH, seed, 'utf8');
  }
}

export function readDb() {
  ensureDb();
  const now = Date.now();
  if (cache && now - cacheTime < CACHE_TTL_MS) return cache;

  try {
    cache = JSON.parse(fs.readFileSync(DB_PATH, 'utf8') || '[]');
  } catch {
    cache = [];
  }
  cacheTime = now;
  return cache;
}

export function writeDb(data) {
  ensureDb();
  cache = data;
  cacheTime = Date.now();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function invalidateCache() {
  cache = null;
  cacheTime = 0;
}
