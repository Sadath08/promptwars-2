import { readDb, callOpenAI } from './_helpers.js';
import { validateChat } from '../lib/validators.js';
import { applyApiSecurity } from './_security.js';

export default async function handler(req, res) {
  applyApiSecurity(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  try {
    const { message, history } = validateChat(req.body);

    const db = readDb();
    const recent = db.slice(-5).map((e, i) =>
      `Check-in #${i+1}: Mood ${e.mood}/10, Sleep ${e.sleep}h, Subject: ${e.subject}, "${e.journal}"`
    ).join('\n');

    const msgs = history.map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));
    msgs.push({ role: 'user', content: message });

    const result = await callOpenAI(
      `You are MindCode, a warm, empathetic companion for a student preparing for exams.
Recent check-in context:\n${recent || "No entries yet."}\n
Rules:
- Return JSON: {"reply":"","crisis_flag":false}
- crisis_flag: true ONLY for suicidal ideation, self-harm, hopelessness about living.
- If crisis: calm supportive message + suggest helpline. Never diagnose.
- Validate feelings first, never dismiss. Never diagnose conditions. Not a tutor.
- Keep replies conversational, 2-4 sentences. Reference their check-in data when relevant.`,
      msgs
    );
    return res.status(200).json(result);
  } catch (err) {
    console.error('[chat]', err.message);
    return res.status(err.status || 500).json({ error: err.message });
  }
}
