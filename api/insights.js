import { readDb, callOpenAI } from './_helpers.js';
import { hasEnoughEntries } from '../lib/validators.js';
import { applyApiSecurity } from './_security.js';

export default async function handler(req, res) {
  applyApiSecurity(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });

  try {
    const db = readDb();
    if (!hasEnoughEntries(db.length)) return res.status(400).json({ error: 'Need at least 5 check-ins to unlock patterns.' });

    const history = db.map((e, i) =>
      `#${i+1} (${new Date(e.timestamp).toLocaleDateString()}): Mood ${e.mood}/10, Sleep ${e.sleep}h, Subject: ${e.subject}, Days left: ${e.daysUntilExam}. Journal: "${e.journal}"`
    ).join('\n');

    const result = await callOpenAI(
      `You are MindCode, a pattern decoder. Analyze this student's check-in history and find hidden stress correlations.
Return JSON: {"insights":["","",""]}
- Exactly 2-3 specific, data-driven insights connecting variables (sleep↔mood, subject↔stress, exam proximity↔anxiety).
- Reference actual numbers from the data. Be specific, not generic.`,
      [{ role: 'user', content: history }]
    );
    return res.status(200).json(result);
  } catch (err) {
    console.error('[insights]', err.message);
    return res.status(500).json({ error: err.message });
  }
}
