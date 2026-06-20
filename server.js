import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_DB = path.join(__dirname, 'db.json');
const DB_PATH = process.env.VERCEL ? path.join('/tmp', 'mindcode-db.json') : LOCAL_DB;
const PORT = 3000;

function ensureDb() {
  if (process.env.VERCEL && !fs.existsSync(DB_PATH)) {
    const seed = fs.existsSync(LOCAL_DB) ? fs.readFileSync(LOCAL_DB, 'utf8') : '[]';
    fs.writeFileSync(DB_PATH, seed, 'utf8');
  }
}

// ── Load .env.local ──────────────────────────────────────────────────
const envPath = path.join(__dirname, '.env.local');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const t = line.trim();
    if (!t || t.startsWith('#')) return;
    const idx = t.indexOf('=');
    if (idx > 0) {
      const key = t.slice(0, idx).trim();
      const val = t.slice(idx + 1).trim();
      if (key) process.env[key] = val;
    }
  });
}

// ── Simple JSON DB helpers ───────────────────────────────────────────
function readDb() {
  ensureDb();
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8') || '[]');
  } catch { return []; }
}
function writeDb(data) {
  ensureDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// ── Reminder state (in-memory, resets on restart — good enough for demo) ─
let pendingReminder = false;

// ── OpenAI helper ────────────────────────────────────────────────────
async function callOpenAI(systemPrompt, messages) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === 'your-key-here') {
    throw new Error('OPENAI_API_KEY is not set. Add it to .env.local');
  }
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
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

// ── Route handlers ───────────────────────────────────────────────────

async function handleCheckin(body) {
  const { mood, sleep, subject, daysUntilExam, journal } = body;
  if (!journal) throw Object.assign(new Error('Missing required fields'), { status: 400 });

  const entry = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    mood: Number(mood), sleep: Number(sleep),
    subject: String(subject), daysUntilExam: Number(daysUntilExam),
    journal: String(journal)
  };
  const db = readDb(); db.push(entry); writeDb(db);
  pendingReminder = false;

  const sys = `You are MindCode, a supportive AI companion for exam students.
Analyze this student's check-in and return JSON: {"reflection":"","coping_suggestion":"","crisis_flag":false}
- crisis_flag: true ONLY if the student expresses suicidal ideation, self-harm intent, or deep hopelessness about living. Use your judgment.
- If crisis: give a gentle supportive reflection + suggest contacting a helpline. Never diagnose.
- If no crisis: 3-4 sentence personalized reflection + ONE concrete coping suggestion matched to their entry.
- Never say "you have depression/anxiety". Only reflect feelings.`;

  return await callOpenAI(sys, [{ role: 'user', content:
    `Mood: ${entry.mood}/10, Sleep: ${entry.sleep}h, Subject: ${entry.subject}, Days until exam: ${entry.daysUntilExam}\nJournal: "${entry.journal}"` }]);
}

async function handleInsights() {
  const db = readDb();
  if (db.length < 5) throw Object.assign(new Error('Need at least 5 check-ins to unlock patterns.'), { status: 400 });

  const history = db.map((e, i) =>
    `#${i+1} (${new Date(e.timestamp).toLocaleDateString()}): Mood ${e.mood}/10, Sleep ${e.sleep}h, Subject: ${e.subject}, Days left: ${e.daysUntilExam}. Journal: "${e.journal}"`
  ).join('\n');

  const sys = `You are MindCode, a pattern decoder. Analyze this student's check-in history and find hidden stress correlations.
Return JSON: {"insights":["","",""]}
- Exactly 2-3 specific, data-driven insights connecting variables (e.g. sleep↔mood, subject↔stress, exam proximity↔anxiety).
- Reference actual numbers from the data. Be specific, not generic.`;

  return await callOpenAI(sys, [{ role: 'user', content: history }]);
}

async function handleChat(body) {
  const { message, history } = body;
  if (!message) throw Object.assign(new Error('Message required'), { status: 400 });

  const db = readDb();
  const recent = db.slice(-5).map((e, i) =>
    `Check-in #${i+1}: Mood ${e.mood}/10, Sleep ${e.sleep}h, Subject: ${e.subject}, "${e.journal}"`
  ).join('\n');

  const sys = `You are MindCode, a warm, empathetic companion for a student preparing for exams.
Recent check-in context:\n${recent || "No entries yet."}\n
Rules:
- Return JSON: {"reply":"","crisis_flag":false}
- crisis_flag: true ONLY for suicidal ideation, self-harm, hopelessness about living. Use your judgment.
- If crisis: calm supportive message + suggest helpline. Never diagnose.
- Validate feelings first, never dismiss. Never diagnose conditions. Not a tutor.
- Keep replies conversational, 2-4 sentences. Reference their check-in data when relevant.`;

  const msgs = (history || []).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));
  msgs.push({ role: 'user', content: message });

  return await callOpenAI(sys, msgs);
}

function handleEntries() { return readDb(); }

function handleReminder() {
  const db = readDb();
  const today = new Date().toISOString().split('T')[0];
  const has = db.some(e => new Date(e.timestamp).toISOString().split('T')[0] === today);
  pendingReminder = !has;
  return { pending_reminder: pendingReminder, today, hasTodayCheckin: has };
}

function handleReminderStatus() { return { pending_reminder: pendingReminder }; }

// ── HTTP server ──────────────────────────────────────────────────────

async function parseBody(req) {
  return new Promise(resolve => {
    let b = '';
    req.on('data', c => b += c);
    req.on('end', () => { try { resolve(JSON.parse(b)); } catch { resolve({}); } });
  });
}

const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;

  // API routes
  if (p.startsWith('/api/')) {
    const body = req.method === 'POST' ? await parseBody(req) : null;
    res.setHeader('Content-Type', 'application/json');
    try {
      let result;
      if (p === '/api/checkin' && req.method === 'POST') result = await handleCheckin(body);
      else if (p === '/api/insights' && req.method === 'GET') result = await handleInsights();
      else if (p === '/api/chat' && req.method === 'POST') result = await handleChat(body);
      else if (p === '/api/entries' && req.method === 'GET') result = handleEntries();
      else if (p === '/api/reminder') result = handleReminder();
      else if (p === '/api/reminder-status') result = handleReminderStatus();
      else { res.writeHead(404); res.end(JSON.stringify({ error: 'Not found' })); return; }
      res.writeHead(200); res.end(JSON.stringify(result));
    } catch (err) {
      console.error(`[${p}]`, err.message);
      res.writeHead(err.status || 500);
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // Static files from public/
  let fp = path.join(__dirname, 'public', p === '/' ? 'index.html' : p);
  if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) fp = path.join(__dirname, 'public', 'index.html');

  const ext = path.extname(fp);
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(500); res.end('Error'); return; }
    res.writeHead(200, { 'Content-Type': types[ext] || 'text/html' });
    res.end(data);
  });
});

server.listen(PORT, () => console.log(`\n  🧠 MindCode running → http://localhost:${PORT}\n`));
