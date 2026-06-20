import { readDb, writeDb, callOpenAI } from './_helpers.js';
import { validateCheckin } from '../lib/validators.js';
import { applyApiSecurity } from './_security.js';

export default async function handler(req, res) {
  applyApiSecurity(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  try {
    const validated = validateCheckin(req.body);
    const entry = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      ...validated
    };
    const db = readDb(); db.push(entry); writeDb(db);

    const result = await callOpenAI(
      `You are MindCode, a supportive AI companion for exam students.
Analyze this student's check-in and return JSON: {"reflection":"","coping_suggestion":"","crisis_flag":false}
- crisis_flag: true ONLY if the student expresses suicidal ideation, self-harm intent, or deep hopelessness about living.
- If crisis: gentle supportive reflection + suggest contacting a helpline. Never diagnose.
- If no crisis: 3-4 sentence personalized reflection + ONE concrete coping suggestion.
- Never say "you have depression/anxiety". Only reflect feelings.`,
      [{ role: 'user', content: `Mood: ${entry.mood}/10, Sleep: ${entry.sleep}h, Subject: ${entry.subject}, Days until exam: ${entry.daysUntilExam}\nJournal: "${entry.journal}"` }]
    );
    return res.status(200).json(result);
  } catch (err) {
    console.error('[checkin]', err.message);
    return res.status(err.status || 500).json({ error: err.message });
  }
}
