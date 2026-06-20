import { readDb } from './_helpers.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
  try {
    const db = readDb();
    const today = new Date().toISOString().split('T')[0];
    const has = db.some(e => new Date(e.timestamp).toISOString().split('T')[0] === today);
    return res.status(200).json({ pending_reminder: !has });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
