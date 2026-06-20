import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DB = path.join(__dirname, '..', 'db.json');
// Vercel serverless: project files are read-only — use /tmp for writes
const DB_PATH = process.env.VERCEL ? path.join('/tmp', 'mindcode-db.json') : LOCAL_DB;

function ensureDb() {
  if (process.env.VERCEL && !fs.existsSync(DB_PATH)) {
    const seed = fs.existsSync(LOCAL_DB) ? fs.readFileSync(LOCAL_DB, 'utf8') : '[]';
    fs.writeFileSync(DB_PATH, seed, 'utf8');
  }
}

export function readDb() {
  ensureDb();
  try { return JSON.parse(fs.readFileSync(DB_PATH, 'utf8') || '[]'); }
  catch { return []; }
}

export function writeDb(data) {
  ensureDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export async function callOpenAI(systemPrompt, messages) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === 'your-key-here') {
    throw new Error('OPENAI_API_KEY is not set');
  }
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      response_format: { type: 'json_object' },
      max_tokens: 1000
    })
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`OpenAI ${res.status}: ${txt}`);
  }
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content.trim());
}
