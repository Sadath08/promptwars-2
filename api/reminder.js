import { readDb } from './_helpers.js';

export default async function handler(req, res) {
  try {
    const db = readDb();
    const today = new Date().toISOString().split('T')[0];
    const has = db.some(e => new Date(e.timestamp).toISOString().split('T')[0] === today);
    return res.status(200).json({ pending_reminder: !has, today, hasTodayCheckin: has });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
